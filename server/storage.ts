import { 
  type User, 
  type InsertUser, 
  type Page, 
  type InsertPage,
  type Database,
  type InsertDatabase,
  type DatabaseProperty,
  type DatabaseRow,
  type DatabaseView,
  type DatabaseRowValue
} from "@shared/schema";
import { randomUUID } from "crypto";

// Storage interface for all CRUD operations
export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Database operations
  createDatabase(database: InsertDatabase): Promise<Database>;
  getDatabase(id: string): Promise<Database | undefined>;
  updateDatabase(id: string, updates: Partial<Database>): Promise<Database | undefined>;
  deleteDatabase(id: string): Promise<boolean>;
  
  // Database Properties operations
  createDatabaseProperty(property: Omit<DatabaseProperty, 'id' | 'createdAt' | 'updatedAt'>): Promise<DatabaseProperty>;
  getDatabaseProperties(databaseId: string): Promise<DatabaseProperty[]>;
  updateDatabaseProperty(id: string, updates: Partial<DatabaseProperty>): Promise<DatabaseProperty | undefined>;
  deleteDatabaseProperty(id: string): Promise<boolean>;
  
  // Database Rows operations
  createDatabaseRow(row: Omit<DatabaseRow, 'id' | 'createdAt' | 'updatedAt'>): Promise<DatabaseRow>;
  getDatabaseRows(databaseId: string): Promise<DatabaseRow[]>;
  updateDatabaseRow(id: string, updates: Partial<DatabaseRow>): Promise<DatabaseRow | undefined>;
  deleteDatabaseRow(id: string): Promise<boolean>;
  
  // Database Row Values operations
  setRowValue(rowId: string, propertyId: string, value: any): Promise<DatabaseRowValue>;
  getRowValues(rowId: string): Promise<DatabaseRowValue[]>;
  deleteRowValue(rowId: string, propertyId: string): Promise<boolean>;
  
  // Database Views operations
  createDatabaseView(view: Omit<DatabaseView, 'id' | 'createdAt' | 'updatedAt'>): Promise<DatabaseView>;
  getDatabaseViews(databaseId: string): Promise<DatabaseView[]>;
  updateDatabaseView(id: string, updates: Partial<DatabaseView>): Promise<DatabaseView | undefined>;
  deleteDatabaseView(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private databases: Map<string, Database>;
  private databaseProperties: Map<string, DatabaseProperty>;
  private databaseRows: Map<string, DatabaseRow>;
  private databaseRowValues: Map<string, DatabaseRowValue>;
  private databaseViews: Map<string, DatabaseView>;

  constructor() {
    this.users = new Map();
    this.databases = new Map();
    this.databaseProperties = new Map();
    this.databaseRows = new Map();
    this.databaseRowValues = new Map();
    this.databaseViews = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const now = new Date();
    const user: User = { 
      ...insertUser, 
      id, 
      avatar: null,
      preferences: null,
      createdAt: now,
      updatedAt: now
    };
    this.users.set(id, user);
    return user;
  }

  // Database operations
  async createDatabase(database: InsertDatabase): Promise<Database> {
    const id = randomUUID();
    const now = new Date();
    const newDatabase: Database = {
      ...database,
      id,
      createdAt: now,
      updatedAt: now
    };
    this.databases.set(id, newDatabase);
    return newDatabase;
  }

  async getDatabase(id: string): Promise<Database | undefined> {
    return this.databases.get(id);
  }

  async updateDatabase(id: string, updates: Partial<Database>): Promise<Database | undefined> {
    const database = this.databases.get(id);
    if (!database) return undefined;
    
    const updatedDatabase = {
      ...database,
      ...updates,
      updatedAt: new Date()
    };
    this.databases.set(id, updatedDatabase);
    return updatedDatabase;
  }

  async deleteDatabase(id: string): Promise<boolean> {
    const deleted = this.databases.delete(id);
    if (deleted) {
      // Cascade delete: use the dedicated delete methods to ensure proper cleanup
      const propertiesToDelete = Array.from(this.databaseProperties.keys()).filter(propId => {
        const prop = this.databaseProperties.get(propId);
        return prop?.databaseId === id;
      });
      
      const rowsToDelete = Array.from(this.databaseRows.keys()).filter(rowId => {
        const row = this.databaseRows.get(rowId);
        return row?.databaseId === id;
      });
      
      const viewsToDelete = Array.from(this.databaseViews.keys()).filter(viewId => {
        const view = this.databaseViews.get(viewId);
        return view?.databaseId === id;
      });

      // Use dedicated delete methods to ensure cascading cleanup
      for (const propId of propertiesToDelete) {
        await this.deleteDatabaseProperty(propId);
      }
      
      for (const rowId of rowsToDelete) {
        await this.deleteDatabaseRow(rowId);
      }
      
      for (const viewId of viewsToDelete) {
        await this.deleteDatabaseView(viewId);
      }
    }
    return deleted;
  }

  // Database Properties operations
  async createDatabaseProperty(property: Omit<DatabaseProperty, 'id' | 'createdAt' | 'updatedAt'>): Promise<DatabaseProperty> {
    // Validate that the database exists
    if (!this.databases.has(property.databaseId)) {
      throw new Error(`Database with id ${property.databaseId} does not exist`);
    }
    
    const id = randomUUID();
    const now = new Date();
    const newProperty: DatabaseProperty = {
      ...property,
      id,
      createdAt: now,
      updatedAt: now
    };
    this.databaseProperties.set(id, newProperty);
    return newProperty;
  }

  async getDatabaseProperties(databaseId: string): Promise<DatabaseProperty[]> {
    return Array.from(this.databaseProperties.values()).filter(
      prop => prop.databaseId === databaseId
    );
  }

  async updateDatabaseProperty(id: string, updates: Partial<DatabaseProperty>): Promise<DatabaseProperty | undefined> {
    const property = this.databaseProperties.get(id);
    if (!property) return undefined;
    
    // If databaseId is being changed, validate the target database exists
    if (updates.databaseId && updates.databaseId !== property.databaseId) {
      if (!this.databases.has(updates.databaseId)) {
        throw new Error(`Target database with id ${updates.databaseId} does not exist`);
      }
      
      // Clean up orphaned row values when changing database
      // Remove all row values for this property since they would be mismatched
      const valuesToDelete = Array.from(this.databaseRowValues.keys()).filter(valueId => {
        const value = this.databaseRowValues.get(valueId);
        return value?.propertyId === id;
      });
      valuesToDelete.forEach(valueId => this.databaseRowValues.delete(valueId));
    }
    
    const updatedProperty = {
      ...property,
      ...updates,
      updatedAt: new Date()
    };
    this.databaseProperties.set(id, updatedProperty);
    return updatedProperty;
  }

  async deleteDatabaseProperty(id: string): Promise<boolean> {
    const deleted = this.databaseProperties.delete(id);
    if (deleted) {
      // Cascade delete: remove all row values for this property
      const valuesToDelete = Array.from(this.databaseRowValues.keys()).filter(valueId => {
        const value = this.databaseRowValues.get(valueId);
        return value?.propertyId === id;
      });
      valuesToDelete.forEach(valueId => this.databaseRowValues.delete(valueId));
    }
    return deleted;
  }

  // Database Rows operations
  async createDatabaseRow(row: Omit<DatabaseRow, 'id' | 'createdAt' | 'updatedAt'>): Promise<DatabaseRow> {
    // Validate that the database exists
    if (!this.databases.has(row.databaseId)) {
      throw new Error(`Database with id ${row.databaseId} does not exist`);
    }
    
    const id = randomUUID();
    const now = new Date();
    const newRow: DatabaseRow = {
      ...row,
      id,
      createdAt: now,
      updatedAt: now
    };
    this.databaseRows.set(id, newRow);
    return newRow;
  }

  async getDatabaseRows(databaseId: string): Promise<DatabaseRow[]> {
    return Array.from(this.databaseRows.values()).filter(
      row => row.databaseId === databaseId
    );
  }

  async updateDatabaseRow(id: string, updates: Partial<DatabaseRow>): Promise<DatabaseRow | undefined> {
    const row = this.databaseRows.get(id);
    if (!row) return undefined;
    
    // If databaseId is being changed, validate the target database exists
    if (updates.databaseId && updates.databaseId !== row.databaseId) {
      if (!this.databases.has(updates.databaseId)) {
        throw new Error(`Target database with id ${updates.databaseId} does not exist`);
      }
      
      // Clean up orphaned row values when changing database
      // Remove all values for this row since they would be mismatched
      const valuesToDelete = Array.from(this.databaseRowValues.keys()).filter(valueId => {
        const value = this.databaseRowValues.get(valueId);
        return value?.rowId === id;
      });
      valuesToDelete.forEach(valueId => this.databaseRowValues.delete(valueId));
    }
    
    const updatedRow = {
      ...row,
      ...updates,
      updatedAt: new Date()
    };
    this.databaseRows.set(id, updatedRow);
    return updatedRow;
  }

  async deleteDatabaseRow(id: string): Promise<boolean> {
    const deleted = this.databaseRows.delete(id);
    if (deleted) {
      // Cascade delete: remove all values for this row
      const valuesToDelete = Array.from(this.databaseRowValues.keys()).filter(valueId => {
        const value = this.databaseRowValues.get(valueId);
        return value?.rowId === id;
      });
      valuesToDelete.forEach(valueId => this.databaseRowValues.delete(valueId));
    }
    return deleted;
  }

  // Database Row Values operations
  async setRowValue(rowId: string, propertyId: string, value: any): Promise<DatabaseRowValue> {
    // Validate that the row and property exist
    const row = this.databaseRows.get(rowId);
    const property = this.databaseProperties.get(propertyId);
    
    if (!row) {
      throw new Error(`Row with id ${rowId} does not exist`);
    }
    if (!property) {
      throw new Error(`Property with id ${propertyId} does not exist`);
    }
    
    // Critical validation: ensure row and property belong to the same database
    if (row.databaseId !== property.databaseId) {
      throw new Error(`Row ${rowId} and property ${propertyId} belong to different databases`);
    }
    
    const id = randomUUID();
    const now = new Date();
    const rowValue: DatabaseRowValue = {
      id,
      rowId,
      propertyId,
      value,
      createdAt: now,
      updatedAt: now
    };
    
    // Remove existing value for this row/property combination
    const existingKey = Array.from(this.databaseRowValues.keys()).find(key => {
      const existing = this.databaseRowValues.get(key);
      return existing?.rowId === rowId && existing?.propertyId === propertyId;
    });
    if (existingKey) {
      this.databaseRowValues.delete(existingKey);
    }
    
    this.databaseRowValues.set(id, rowValue);
    return rowValue;
  }

  async getRowValues(rowId: string): Promise<DatabaseRowValue[]> {
    return Array.from(this.databaseRowValues.values()).filter(
      value => value.rowId === rowId
    );
  }

  async deleteRowValue(rowId: string, propertyId: string): Promise<boolean> {
    const key = Array.from(this.databaseRowValues.keys()).find(key => {
      const value = this.databaseRowValues.get(key);
      return value?.rowId === rowId && value?.propertyId === propertyId;
    });
    return key ? this.databaseRowValues.delete(key) : false;
  }

  // Database Views operations
  async createDatabaseView(view: Omit<DatabaseView, 'id' | 'createdAt' | 'updatedAt'>): Promise<DatabaseView> {
    // Validate that the database exists
    if (!this.databases.has(view.databaseId)) {
      throw new Error(`Database with id ${view.databaseId} does not exist`);
    }
    
    const id = randomUUID();
    const now = new Date();
    const newView: DatabaseView = {
      ...view,
      id,
      createdAt: now,
      updatedAt: now
    };
    this.databaseViews.set(id, newView);
    return newView;
  }

  async getDatabaseViews(databaseId: string): Promise<DatabaseView[]> {
    return Array.from(this.databaseViews.values()).filter(
      view => view.databaseId === databaseId
    );
  }

  async updateDatabaseView(id: string, updates: Partial<DatabaseView>): Promise<DatabaseView | undefined> {
    const view = this.databaseViews.get(id);
    if (!view) return undefined;
    
    // If databaseId is being changed, validate the target database exists
    if (updates.databaseId && updates.databaseId !== view.databaseId) {
      if (!this.databases.has(updates.databaseId)) {
        throw new Error(`Target database with id ${updates.databaseId} does not exist`);
      }
    }
    
    const updatedView = {
      ...view,
      ...updates,
      updatedAt: new Date()
    };
    this.databaseViews.set(id, updatedView);
    return updatedView;
  }

  async deleteDatabaseView(id: string): Promise<boolean> {
    return this.databaseViews.delete(id);
  }
}

export const storage = new MemStorage();
