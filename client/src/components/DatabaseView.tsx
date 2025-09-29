import { useState, useRef, useEffect } from "react";
import { 
  Table, 
  Calendar, 
  Grid3x3, 
  List, 
  Image as ImageIcon,
  History,
  Plus,
  Filter,
  ArrowUpDown,
  MoreHorizontal,
  Edit,
  Trash2,
  Check,
  X,
  Calculator,
  Eye,
  EyeOff,
  ChevronDown,
  Search,
  SortAsc,
  SortDesc,
  Group
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue 
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type DatabaseViewType = 'table' | 'board' | 'list' | 'calendar' | 'gallery' | 'timeline';

export interface DatabaseProperty {
  id: string;
  name: string;
  type: 'title' | 'text' | 'number' | 'select' | 'multiselect' | 'date' | 'person' | 'files' | 'url' | 'email' | 'phone' | 'checkbox' | 'formula' | 'relation' | 'rollup' | 'created_time' | 'created_by' | 'last_edited_time' | 'last_edited_by';
  options?: {
    selectOptions?: { id: string; name: string; color: string }[];
    format?: string;
    expression?: string;
    relationDatabaseId?: string;
    rollupPropertyName?: string;
    rollupFunction?: 'count' | 'count_values' | 'empty' | 'not_empty' | 'unique' | 'sum' | 'average' | 'median' | 'min' | 'max';
  };
  visible?: boolean;
  width?: number;
}

export interface DatabaseRow {
  id: string;
  properties: Record<string, any>;
  createdAt?: Date;
  updatedAt?: Date;
  createdBy?: string;
  lastEditedBy?: string;
}

export interface DatabaseFilter {
  property: string;
  condition: 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'starts_with' | 'ends_with' | 'is_empty' | 'is_not_empty' | 'greater_than' | 'less_than' | 'greater_than_or_equal' | 'less_than_or_equal' | 'before' | 'after' | 'on_or_before' | 'on_or_after' | 'is_checked' | 'is_not_checked';
  value?: any;
}

export interface DatabaseSort {
  property: string;
  direction: 'ascending' | 'descending';
}

export interface DatabaseGroup {
  property: string;
}

interface DatabaseViewProps {
  title: string;
  properties: DatabaseProperty[];
  rows: DatabaseRow[];
  viewType: DatabaseViewType;
  onViewTypeChange: (type: DatabaseViewType) => void;
  onRowAdd: () => void;
  onRowEdit: (rowId: string) => void;
  onRowDelete: (rowId: string) => void;
  onPropertyAdd: (property: DatabaseProperty) => void;
  onPropertyEdit: (propertyId: string, updates: Partial<DatabaseProperty>) => void;
  onPropertyDelete: (propertyId: string) => void;
  onCellEdit: (rowId: string, propertyId: string, value: any) => void;
  filters?: DatabaseFilter[];
  sorts?: DatabaseSort[];
  groupBy?: DatabaseGroup;
  onFiltersChange?: (filters: DatabaseFilter[]) => void;
  onSortsChange?: (sorts: DatabaseSort[]) => void;
  onGroupByChange?: (groupBy?: DatabaseGroup) => void;
}

const viewTypes = [
  { type: 'table' as DatabaseViewType, icon: Table, label: 'Tabela' },
  { type: 'board' as DatabaseViewType, icon: Grid3x3, label: 'Quadro' },
  { type: 'list' as DatabaseViewType, icon: List, label: 'Lista' },
  { type: 'calendar' as DatabaseViewType, icon: Calendar, label: 'Calendário' },
  { type: 'gallery' as DatabaseViewType, icon: ImageIcon, label: 'Galeria' },
  { type: 'timeline' as DatabaseViewType, icon: History, label: 'Linha do tempo' }
];

const propertyTypes = [
  { type: 'text', label: 'Texto', description: 'Texto simples' },
  { type: 'number', label: 'Número', description: 'Valores numéricos' },
  { type: 'select', label: 'Seleção', description: 'Escolha uma opção' },
  { type: 'multiselect', label: 'Seleção múltipla', description: 'Escolha várias opções' },
  { type: 'date', label: 'Data', description: 'Datas e horários' },
  { type: 'person', label: 'Pessoa', description: 'Nome de pessoa' },
  { type: 'checkbox', label: 'Checkbox', description: 'Verdadeiro/Falso' },
  { type: 'url', label: 'URL', description: 'Links da web' },
  { type: 'email', label: 'Email', description: 'Endereços de email' },
  { type: 'phone', label: 'Telefone', description: 'Números de telefone' }
];

const defaultColors = [
  '#ff4757', '#2ed573', '#1e90ff', '#ffa502', '#8b5cf6', '#ff6348',
  '#5352ed', '#70a1ff', '#7bed9f', '#ff7675', '#fdcb6e', '#6c5ce7'
];

export default function DatabaseView({ 
  title, 
  properties, 
  rows, 
  viewType, 
  onViewTypeChange,
  onRowAdd,
  onRowEdit,
  onRowDelete,
  onPropertyAdd,
  onPropertyEdit,
  onPropertyDelete,
  onCellEdit,
  filters = [],
  sorts = [],
  groupBy,
  onFiltersChange,
  onSortsChange,
  onGroupByChange
}: DatabaseViewProps) {
  const [editingCell, setEditingCell] = useState<{rowId: string, propertyId: string} | null>(null);
  const [editValue, setEditValue] = useState<any>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showPropertyDialog, setShowPropertyDialog] = useState(false);
  const [newPropertyType, setNewPropertyType] = useState<string>('text');
  const [newPropertyName, setNewPropertyName] = useState('');
  const [newPropertyOptions, setNewPropertyOptions] = useState<any>({});
  const [searchTerm, setSearchTerm] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  
  // Auto-focus when editing
  useEffect(() => {
    if (editingCell && inputRef.current) {
      inputRef.current.focus();
    }
  }, [editingCell]);

  // Helper functions for formula evaluation
  const evaluateFormula = (expression: string, row: DatabaseRow, allRows: DatabaseRow[]): any => {
    try {
      // Simple formula evaluator - in production would use a proper parser
      const scope = {
        ...row.properties,
        COUNT: () => allRows.length,
        SUM: (prop: string) => allRows.reduce((sum, r) => sum + (Number(r.properties[prop]) || 0), 0),
        AVG: (prop: string) => {
          const values = allRows.map(r => Number(r.properties[prop])).filter(v => !isNaN(v));
          return values.length > 0 ? values.reduce((sum, v) => sum + v, 0) / values.length : 0;
        },
        MIN: (prop: string) => Math.min(...allRows.map(r => Number(r.properties[prop])).filter(v => !isNaN(v))),
        MAX: (prop: string) => Math.max(...allRows.map(r => Number(r.properties[prop])).filter(v => !isNaN(v))),
      };
      
      // Basic expression evaluation
      return Function(...Object.keys(scope), `return ${expression}`)(...Object.values(scope));
    } catch {
      return 'ERROR';
    }
  };

  const handleCellEdit = (rowId: string, propertyId: string, currentValue: any) => {
    setEditingCell({ rowId, propertyId });
    setEditValue(currentValue);
  };

  const handleCellSave = () => {
    if (editingCell) {
      onCellEdit(editingCell.rowId, editingCell.propertyId, editValue);
      setEditingCell(null);
      setEditValue(null);
    }
  };

  const handleCellCancel = () => {
    setEditingCell(null);
    setEditValue(null);
  };

  const handleCreateProperty = () => {
    if (!newPropertyName.trim()) return;
    
    const newProperty: DatabaseProperty = {
      id: `prop_${Date.now()}`,
      name: newPropertyName.trim(),
      type: newPropertyType as any,
      options: newPropertyOptions,
      visible: true,
      width: 150
    };
    
    // Call onPropertyAdd with the complete property data
    onPropertyAdd?.(newProperty);
    
    // Reset form
    setNewPropertyName('');
    setNewPropertyType('text');
    setNewPropertyOptions({});
    setShowPropertyDialog(false);
  };

  const addSelectOption = () => {
    const options = newPropertyOptions.selectOptions || [];
    const newOption = {
      id: `opt_${Date.now()}`,
      name: `Opção ${options.length + 1}`,
      color: defaultColors[options.length % defaultColors.length]
    };
    setNewPropertyOptions({
      ...newPropertyOptions,
      selectOptions: [...options, newOption]
    });
  };

  const updateSelectOption = (index: number, updates: any) => {
    const options = [...(newPropertyOptions.selectOptions || [])];
    options[index] = { ...options[index], ...updates };
    setNewPropertyOptions({
      ...newPropertyOptions,
      selectOptions: options
    });
  };

  const removeSelectOption = (index: number) => {
    const options = [...(newPropertyOptions.selectOptions || [])];
    options.splice(index, 1);
    setNewPropertyOptions({
      ...newPropertyOptions,
      selectOptions: options
    });
  };

  const addFilter = () => {
    const newFilter: DatabaseFilter = {
      property: properties[0]?.id || '',
      condition: 'equals',
      value: ''
    };
    onFiltersChange?.([...filters, newFilter]);
  };

  const updateFilter = (index: number, updates: Partial<DatabaseFilter>) => {
    const updatedFilters = [...filters];
    updatedFilters[index] = { ...updatedFilters[index], ...updates };
    onFiltersChange?.(updatedFilters);
  };

  const removeFilter = (index: number) => {
    onFiltersChange?.(filters.filter((_, i) => i !== index));
  };

  const applyFilters = (rows: DatabaseRow[]) => {
    return rows.filter(row => {
      return filters.every(filter => {
        const value = row.properties[filter.property];
        switch (filter.condition) {
          case 'equals': return value === filter.value;
          case 'not_equals': return value !== filter.value;
          case 'contains': return String(value).toLowerCase().includes(String(filter.value).toLowerCase());
          case 'not_contains': return !String(value).toLowerCase().includes(String(filter.value).toLowerCase());
          case 'is_empty': return !value;
          case 'is_not_empty': return !!value;
          case 'is_checked': return value === true;
          case 'is_not_checked': return value !== true;
          default: return true;
        }
      });
    });
  };

  const applySorts = (rows: DatabaseRow[]) => {
    return rows.sort((a, b) => {
      for (const sort of sorts) {
        const aVal = a.properties[sort.property];
        const bVal = b.properties[sort.property];
        let comparison = 0;
        
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          comparison = aVal - bVal;
        } else {
          comparison = String(aVal).localeCompare(String(bVal));
        }
        
        if (comparison !== 0) {
          return sort.direction === 'ascending' ? comparison : -comparison;
        }
      }
      return 0;
    });
  };

  const renderEditableCell = (row: DatabaseRow, property: DatabaseProperty) => {
    const value = property.type === 'formula' && property.options?.expression 
      ? evaluateFormula(property.options.expression, row, rows)
      : row.properties[property.id];
    
    const isEditing = editingCell?.rowId === row.id && editingCell?.propertyId === property.id;
    
    if (isEditing && property.type !== 'formula') {
      return (
        <div className="flex items-center gap-1">
          {property.type === 'checkbox' ? (
            <Checkbox 
              checked={editValue}
              onCheckedChange={setEditValue}
            />
          ) : property.type === 'select' ? (
            <Select value={editValue} onValueChange={setEditValue}>
              <SelectTrigger className="h-6 text-xs">
                <SelectValue placeholder="Selecionar..." />
              </SelectTrigger>
              <SelectContent>
                {property.options?.selectOptions?.map(option => (
                  <SelectItem key={option.id} value={option.name}>{option.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : property.type === 'multiselect' ? (
            <div className="flex flex-wrap gap-1">
              {property.options?.selectOptions?.map(option => {
                const isSelected = Array.isArray(editValue) && editValue.includes(option.name);
                return (
                  <Badge 
                    key={option.id}
                    variant={isSelected ? "default" : "outline"}
                    className="cursor-pointer text-xs"
                    style={{ backgroundColor: isSelected ? option.color : undefined }}
                    onClick={() => {
                      const currentValues = Array.isArray(editValue) ? editValue : [];
                      if (isSelected) {
                        setEditValue(currentValues.filter(v => v !== option.name));
                      } else {
                        setEditValue([...currentValues, option.name]);
                      }
                    }}
                  >
                    {option.name}
                  </Badge>
                );
              })}
            </div>
          ) : property.type === 'date' ? (
            <Input
              ref={inputRef}
              type="date"
              value={editValue || ''}
              onChange={(e) => setEditValue(e.target.value)}
              className="h-6 text-xs"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCellSave();
                if (e.key === 'Escape') handleCellCancel();
              }}
            />
          ) : property.type === 'number' ? (
            <Input
              ref={inputRef}
              type="number"
              value={editValue || ''}
              onChange={(e) => setEditValue(Number(e.target.value))}
              className="h-6 text-xs"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCellSave();
                if (e.key === 'Escape') handleCellCancel();
              }}
            />
          ) : property.type === 'email' ? (
            <Input
              ref={inputRef}
              type="email"
              value={editValue || ''}
              onChange={(e) => setEditValue(e.target.value)}
              className="h-6 text-xs"
              placeholder="email@exemplo.com"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCellSave();
                if (e.key === 'Escape') handleCellCancel();
              }}
            />
          ) : property.type === 'phone' ? (
            <Input
              ref={inputRef}
              type="tel"
              value={editValue || ''}
              onChange={(e) => setEditValue(e.target.value)}
              className="h-6 text-xs"
              placeholder="(11) 99999-9999"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCellSave();
                if (e.key === 'Escape') handleCellCancel();
              }}
            />
          ) : property.type === 'url' ? (
            <Input
              ref={inputRef}
              type="url"
              value={editValue || ''}
              onChange={(e) => setEditValue(e.target.value)}
              className="h-6 text-xs"
              placeholder="https://exemplo.com"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCellSave();
                if (e.key === 'Escape') handleCellCancel();
              }}
            />
          ) : property.type === 'person' ? (
            <Input
              ref={inputRef}
              value={editValue || ''}
              onChange={(e) => setEditValue(e.target.value)}
              className="h-6 text-xs"
              placeholder="Nome da pessoa"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCellSave();
                if (e.key === 'Escape') handleCellCancel();
              }}
            />
          ) : (
            <Input
              ref={inputRef}
              value={editValue || ''}
              onChange={(e) => setEditValue(e.target.value)}
              className="h-6 text-xs"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCellSave();
                if (e.key === 'Escape') handleCellCancel();
              }}
            />
          )}
          <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={handleCellSave}>
            <Check className="h-3 w-3" />
          </Button>
          <Button size="sm" variant="ghost" className="h-6 w-6 p-0" onClick={handleCellCancel}>
            <X className="h-3 w-3" />
          </Button>
        </div>
      );
    }
    
    return (
      <div 
        className="cursor-pointer hover:bg-muted/50 p-1 rounded min-h-[24px] flex items-center"
        onClick={() => property.type !== 'formula' && handleCellEdit(row.id, property.id, value)}
      >
        {renderProperty(property, value)}
      </div>
    );
  };

  const renderProperty = (property: DatabaseProperty, value: any) => {
    if (!value && value !== 0 && value !== false) return <span className="text-muted-foreground text-xs">Vazio</span>;

    switch (property.type) {
      case 'text':
      case 'title':
        return <span className="text-sm">{value}</span>;
        
      case 'number':
        const numValue = typeof value === 'number' ? value : Number(value);
        return (
          <span className="text-sm font-mono">
            {isNaN(numValue) ? value : numValue.toLocaleString('pt-BR')}
          </span>
        );
        
      case 'checkbox':
        return (
          <div className="flex items-center">
            <Checkbox checked={!!value} disabled />
            <span className="ml-2 text-xs text-muted-foreground">
              {value ? 'Marcado' : 'Desmarcado'}
            </span>
          </div>
        );
        
      case 'select':
        const option = property.options?.selectOptions?.find(opt => opt.name === value);
        return (
          <Badge 
            variant="secondary" 
            className="text-xs"
            style={{ backgroundColor: option?.color || undefined }}
          >
            {value}
          </Badge>
        );
        
      case 'multiselect':
        if (!Array.isArray(value) || value.length === 0) {
          return <span className="text-muted-foreground text-xs">Nenhuma seleção</span>;
        }
        return (
          <div className="flex gap-1 flex-wrap">
            {value.map((v, i) => {
              const option = property.options?.selectOptions?.find(opt => opt.name === v);
              return (
                <Badge 
                  key={i} 
                  variant="secondary" 
                  className="text-xs"
                  style={{ backgroundColor: option?.color || undefined }}
                >
                  {v}
                </Badge>
              );
            })}
          </div>
        );
        
      case 'date':
        try {
          const date = new Date(value);
          if (isNaN(date.getTime())) return <span className="text-sm text-destructive">Data inválida</span>;
          return <span className="text-sm">{date.toLocaleDateString('pt-BR')}</span>;
        } catch {
          return <span className="text-sm text-destructive">Data inválida</span>;
        }
        
      case 'person':
        if (!value || typeof value !== 'string') return <span className="text-muted-foreground text-xs">Sem pessoa</span>;
        return (
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center text-xs text-white">
              {value.charAt(0).toUpperCase()}
            </div>
            <span className="text-sm">{value}</span>
          </div>
        );
        
      case 'url':
        if (!value || typeof value !== 'string') return <span className="text-muted-foreground text-xs">Sem URL</span>;
        // Validate URL format
        try {
          new URL(value.startsWith('http') ? value : `https://${value}`);
          return (
            <a 
              href={value.startsWith('http') ? value : `https://${value}`} 
              className="text-primary hover:underline text-sm max-w-48 truncate" 
              target="_blank" 
              rel="noopener noreferrer"
              title={value}
            >
              {value}
            </a>
          );
        } catch {
          return <span className="text-sm text-destructive">URL inválida</span>;
        }
        
      case 'email':
        if (!value || typeof value !== 'string') return <span className="text-muted-foreground text-xs">Sem email</span>;
        // Basic email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) return <span className="text-sm text-destructive">Email inválido</span>;
        return (
          <a 
            href={`mailto:${value}`} 
            className="text-primary hover:underline text-sm"
            title={`Enviar email para ${value}`}
          >
            {value}
          </a>
        );
        
      case 'phone':
        if (!value || typeof value !== 'string') return <span className="text-muted-foreground text-xs">Sem telefone</span>;
        return (
          <a 
            href={`tel:${value.replace(/\D/g, '')}`} 
            className="text-primary hover:underline text-sm"
            title={`Ligar para ${value}`}
          >
            {value}
          </a>
        );
        
      case 'formula':
        return (
          <span className="text-sm font-mono bg-muted/50 px-2 py-1 rounded">
            {value}
          </span>
        );
        
      default:
        return <span className="text-sm">{String(value)}</span>;
    }
  };
  
  // Filter and sort data
  const processedRows = applySorts(applyFilters(rows));

  const renderTableView = () => (
    <div className="border border-border rounded-lg overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              {properties.map(property => (
                <th key={property.id} className="text-left p-3 font-medium text-sm">
                  <div className="flex items-center gap-2">
                    <span>{property.name}</span>
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      className="h-4 w-4 p-0 opacity-0 group-hover:opacity-100"
                      data-testid={`sort-${property.id}`}
                    >
                      <ArrowUpDown className="h-3 w-3" />
                    </Button>
                  </div>
                </th>
              ))}
              <th className="w-12 p-3">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowPropertyDialog(true)}
                  className="h-6 w-6 p-0 hover-elevate"
                  data-testid="button-add-property"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr key={row.id} className="group border-b border-border hover:bg-muted/25">
                {properties.map(property => (
                  <td key={property.id} className="p-3">
                    {renderEditableCell(row, property)}
                  </td>
                ))}
                <td className="p-3">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 hover-elevate"
                        data-testid={`row-menu-${row.id}`}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onRowEdit(row.id)}>
                        <Edit className="h-4 w-4 mr-2" />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => onRowDelete(row.id)}
                        className="text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Excluir
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </td>
              </tr>
            ))}
            <tr className="hover:bg-muted/25">
              <td colSpan={properties.length + 1} className="p-3">
                <Button
                  variant="ghost"
                  onClick={onRowAdd}
                  className="w-full justify-start text-muted-foreground hover-elevate"
                  data-testid="button-add-row"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Novo
                </Button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderBoardView = () => (
    <div className="flex gap-6 overflow-x-auto pb-4">
      {['A fazer', 'Em progresso', 'Concluído'].map(status => (
        <div key={status} className="flex-shrink-0 w-80">
          <div className="bg-muted/50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium text-sm">{status}</h3>
              <Badge variant="secondary" className="text-xs">
                {rows.filter(row => row.properties.status === status).length}
              </Badge>
            </div>
            
            <div className="space-y-3">
              {rows
                .filter(row => row.properties.status === status)
                .map(row => (
                  <div 
                    key={row.id} 
                    className="bg-background border border-border rounded-lg p-3 hover:shadow-sm transition-shadow cursor-pointer hover-elevate"
                    onClick={() => onRowEdit(row.id)}
                    data-testid={`board-card-${row.id}`}
                  >
                    <h4 className="font-medium text-sm mb-2">
                      {row.properties.title || 'Sem título'}
                    </h4>
                    {row.properties.tags && (
                      <div className="flex gap-1 flex-wrap">
                        {Array.isArray(row.properties.tags) ? row.properties.tags.map((tag, i) => (
                          <Badge key={i} variant="outline" className="text-xs">{tag}</Badge>
                        )) : null}
                      </div>
                    )}
                  </div>
                ))}
              
              <Button
                variant="ghost"
                onClick={onRowAdd}
                className="w-full justify-start text-muted-foreground hover-elevate"
                data-testid={`add-card-${status}`}
              >
                <Plus className="h-4 w-4 mr-2" />
                Novo
              </Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  const renderListView = () => (
    <div className="space-y-2">
      {rows.map(row => (
        <div 
          key={row.id}
          className="flex items-center gap-4 p-3 border border-border rounded-lg hover:bg-muted/25 cursor-pointer hover-elevate"
          onClick={() => onRowEdit(row.id)}
          data-testid={`list-item-${row.id}`}
        >
          <div className="flex-1">
            <h4 className="font-medium text-sm">
              {row.properties.title || 'Sem título'}
            </h4>
            {row.properties.description && (
              <p className="text-xs text-muted-foreground mt-1">
                {row.properties.description}
              </p>
            )}
          </div>
          
          {properties.slice(1).map(property => (
            <div key={property.id} className="text-sm">
              {renderProperty(property, row.properties[property.id])}
            </div>
          ))}
        </div>
      ))}
      
      <Button
        variant="ghost"
        onClick={onRowAdd}
        className="w-full justify-start text-muted-foreground hover-elevate"
        data-testid="button-add-list-item"
      >
        <Plus className="h-4 w-4 mr-2" />
        Novo item
      </Button>
    </div>
  );

  const renderView = () => {
    switch (viewType) {
      case 'board':
        return renderBoardView();
      case 'list':
        return renderListView();
      case 'calendar':
        return (
          <div className="text-center py-12 text-muted-foreground">
            <Calendar className="h-12 w-12 mx-auto mb-4" />
            <p>Visualização de calendário em desenvolvimento</p>
          </div>
        );
      case 'gallery':
        return (
          <div className="text-center py-12 text-muted-foreground">
            <ImageIcon className="h-12 w-12 mx-auto mb-4" />
            <p>Visualização de galeria em desenvolvimento</p>
          </div>
        );
      case 'timeline':
        return (
          <div className="text-center py-12 text-muted-foreground">
            <History className="h-12 w-12 mx-auto mb-4" />
            <p>Visualização de linha do tempo em desenvolvimento</p>
          </div>
        );
      default:
        return renderTableView();
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{title}</h1>
        
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm"
            className="hover-elevate"
            data-testid="button-filter"
          >
            <Filter className="h-4 w-4 mr-2" />
            Filtro
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            className="hover-elevate"
            data-testid="button-sort"
          >
            <ArrowUpDown className="h-4 w-4 mr-2" />
            Classificar
          </Button>
        </div>
      </div>

      {/* View Selector */}
      <div className="flex items-center gap-2 border-b border-border pb-2">
        {viewTypes.map(view => {
          const Icon = view.icon;
          return (
            <Button
              key={view.type}
              variant={viewType === view.type ? "default" : "ghost"}
              size="sm"
              onClick={() => onViewTypeChange(view.type)}
              className="flex items-center gap-2 hover-elevate"
              data-testid={`view-${view.type}`}
            >
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{view.label}</span>
            </Button>
          );
        })}
      </div>

      {/* Content */}
      <div className="min-h-96">
        {renderView()}
      </div>

      {/* Create Property Dialog */}
      <Dialog open={showPropertyDialog} onOpenChange={setShowPropertyDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Criar Nova Propriedade</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Property Name */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Nome da Propriedade</label>
              <Input
                value={newPropertyName}
                onChange={(e) => setNewPropertyName(e.target.value)}
                placeholder="Digite o nome da propriedade..."
                className="w-full"
              />
            </div>

            {/* Property Type */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Tipo de Propriedade</label>
              <div className="grid grid-cols-2 gap-2">
                {propertyTypes.map(propType => (
                  <div
                    key={propType.type}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      newPropertyType === propType.type
                        ? 'border-primary bg-primary/10'
                        : 'border-border hover:border-primary/50'
                    }`}
                    onClick={() => {
                      setNewPropertyType(propType.type);
                      setNewPropertyOptions({});
                    }}
                  >
                    <div className="font-medium text-sm">{propType.label}</div>
                    <div className="text-xs text-muted-foreground">{propType.description}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Property Options for Select/Multi-select */}
            {(newPropertyType === 'select' || newPropertyType === 'multiselect') && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Opções</label>
                <div className="space-y-2">
                  {(newPropertyOptions.selectOptions || []).map((option: any, index: number) => (
                    <div key={index} className="flex items-center gap-2">
                      <div
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: option.color }}
                      />
                      <Input
                        value={option.name}
                        onChange={(e) => updateSelectOption(index, { name: e.target.value })}
                        className="flex-1"
                      />
                      <Select
                        value={option.color}
                        onValueChange={(color) => updateSelectOption(index, { color })}
                      >
                        <SelectTrigger className="w-20">
                          <div
                            className="w-4 h-4 rounded"
                            style={{ backgroundColor: option.color }}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {defaultColors.map(color => (
                            <SelectItem key={color} value={color}>
                              <div className="flex items-center gap-2">
                                <div
                                  className="w-4 h-4 rounded"
                                  style={{ backgroundColor: color }}
                                />
                                <span>{color}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => removeSelectOption(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={addSelectOption}
                    className="w-full"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Adicionar Opção
                  </Button>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setShowPropertyDialog(false)}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleCreateProperty}
                disabled={!newPropertyName.trim()}
              >
                Criar Propriedade
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}