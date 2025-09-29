import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";

export async function registerRoutes(app: Express): Promise<Server> {
  // Database routes
  
  // Create database
  app.post('/api/databases', async (req, res) => {
    try {
      const database = await storage.createDatabase(req.body);
      res.json(database);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create database' });
    }
  });

  // Get database
  app.get('/api/databases/:id', async (req, res) => {
    try {
      const database = await storage.getDatabase(req.params.id);
      if (!database) {
        return res.status(404).json({ error: 'Database not found' });
      }
      res.json(database);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get database' });
    }
  });

  // Update database
  app.put('/api/databases/:id', async (req, res) => {
    try {
      const database = await storage.updateDatabase(req.params.id, req.body);
      if (!database) {
        return res.status(404).json({ error: 'Database not found' });
      }
      res.json(database);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update database' });
    }
  });

  // Delete database
  app.delete('/api/databases/:id', async (req, res) => {
    try {
      const deleted = await storage.deleteDatabase(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Database not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete database' });
    }
  });

  // Database Properties routes

  // Create property
  app.post('/api/databases/:databaseId/properties', async (req, res) => {
    try {
      const property = await storage.createDatabaseProperty({
        ...req.body,
        databaseId: req.params.databaseId
      });
      res.json(property);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create property' });
    }
  });

  // Get properties for database
  app.get('/api/databases/:databaseId/properties', async (req, res) => {
    try {
      const properties = await storage.getDatabaseProperties(req.params.databaseId);
      res.json(properties);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get properties' });
    }
  });

  // Update property
  app.put('/api/properties/:id', async (req, res) => {
    try {
      const property = await storage.updateDatabaseProperty(req.params.id, req.body);
      if (!property) {
        return res.status(404).json({ error: 'Property not found' });
      }
      res.json(property);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update property' });
    }
  });

  // Delete property
  app.delete('/api/properties/:id', async (req, res) => {
    try {
      const deleted = await storage.deleteDatabaseProperty(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Property not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete property' });
    }
  });

  // Database Rows routes

  // Create row
  app.post('/api/databases/:databaseId/rows', async (req, res) => {
    try {
      const row = await storage.createDatabaseRow({
        ...req.body,
        databaseId: req.params.databaseId
      });
      res.json(row);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create row' });
    }
  });

  // Get rows for database
  app.get('/api/databases/:databaseId/rows', async (req, res) => {
    try {
      const rows = await storage.getDatabaseRows(req.params.databaseId);
      res.json(rows);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get rows' });
    }
  });

  // Update row
  app.put('/api/rows/:id', async (req, res) => {
    try {
      const row = await storage.updateDatabaseRow(req.params.id, req.body);
      if (!row) {
        return res.status(404).json({ error: 'Row not found' });
      }
      res.json(row);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update row' });
    }
  });

  // Delete row
  app.delete('/api/rows/:id', async (req, res) => {
    try {
      const deleted = await storage.deleteDatabaseRow(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Row not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete row' });
    }
  });

  // Row Values routes

  // Set row value
  app.put('/api/rows/:rowId/values/:propertyId', async (req, res) => {
    try {
      const value = await storage.setRowValue(req.params.rowId, req.params.propertyId, req.body.value);
      res.json(value);
    } catch (error) {
      res.status(500).json({ error: 'Failed to set row value' });
    }
  });

  // Get row values
  app.get('/api/rows/:rowId/values', async (req, res) => {
    try {
      const values = await storage.getRowValues(req.params.rowId);
      res.json(values);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get row values' });
    }
  });

  // Delete row value
  app.delete('/api/rows/:rowId/values/:propertyId', async (req, res) => {
    try {
      const deleted = await storage.deleteRowValue(req.params.rowId, req.params.propertyId);
      if (!deleted) {
        return res.status(404).json({ error: 'Row value not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete row value' });
    }
  });

  // Database Views routes

  // Create view
  app.post('/api/databases/:databaseId/views', async (req, res) => {
    try {
      const view = await storage.createDatabaseView({
        ...req.body,
        databaseId: req.params.databaseId
      });
      res.json(view);
    } catch (error) {
      res.status(500).json({ error: 'Failed to create view' });
    }
  });

  // Get views for database
  app.get('/api/databases/:databaseId/views', async (req, res) => {
    try {
      const views = await storage.getDatabaseViews(req.params.databaseId);
      res.json(views);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get views' });
    }
  });

  // Update view
  app.put('/api/views/:id', async (req, res) => {
    try {
      const view = await storage.updateDatabaseView(req.params.id, req.body);
      if (!view) {
        return res.status(404).json({ error: 'View not found' });
      }
      res.json(view);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update view' });
    }
  });

  // Delete view
  app.delete('/api/views/:id', async (req, res) => {
    try {
      const deleted = await storage.deleteDatabaseView(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: 'View not found' });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete view' });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
