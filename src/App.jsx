import React, { useState, useMemo, useEffect } from 'react';
import { DataGrid, useGridApiRef } from '@mui/x-data-grid';
import { 
  Box, 
  ThemeProvider, 
  createTheme, 
  CssBaseline, 
  IconButton,
  Stack,
  Chip
} from '@mui/material';
import { 
  Add, 
  Remove, 
  DragIndicator
} from '@mui/icons-material';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GridRow } from '@mui/x-data-grid';
import jsonData from '../Database Costs JRS Ro.json';

// Vercel-style minimalist theme
const vercelTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#ffffff',
    },
    secondary: {
      main: '#888888',
    },
    background: {
      default: '#000000',
      paper: '#0a0a0a',
    },
    text: {
      primary: '#ffffff',
      secondary: '#888888',
    },
    divider: '#1a1a1a',
    success: {
      main: '#10b981',
    },
    warning: {
      main: '#b8a8c8',
    },
    info: {
      main: '#3b82f6',
    },
  },
  typography: {
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontSize: 14,
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          backgroundColor: '#0a0a0a',
          border: '1px solid #1a1a1a',
          borderRadius: '8px',
        },
      },
    },
    MuiDataGrid: {
      styleOverrides: {
        root: {
          border: '1px solid #1a1a1a',
          borderRadius: '8px',
          backgroundColor: '#000000',
          '& .MuiDataGrid-cell': {
            borderColor: '#1a1a1a',
            fontSize: '0.875rem',
            padding: '0 16px',
          },
          '& .MuiDataGrid-columnHeader': {
            backgroundColor: '#000000',
            borderColor: '#1a1a1a',
          },
          '& .MuiDataGrid-columnHeaderTitle': {
            fontSize: '0.75rem',
            fontWeight: 600,
            color: '#888888',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          },
          '& .MuiDataGrid-row': {
            '&:hover': {
              backgroundColor: '#0a0a0a',
            },
          },
          '& .MuiDataGrid-footerContainer': {
            borderColor: '#1a1a1a',
            backgroundColor: '#000000',
          },
          // Budget rows (level 0) - linii principale cu border stânga albastru foarte subtil
          '& .budget-row': {
            backgroundColor: 'rgba(59, 130, 246, 0.01)',
            borderLeft: '2px solid rgba(59, 130, 246, 0.15)',
            '&:hover': {
              backgroundColor: 'rgba(59, 130, 246, 0.02)',
              borderLeftColor: 'rgba(59, 130, 246, 0.25)',
            },
          },
          // Expense rows (level 1) - cheltuieli cu ton rose-gray foarte subtil
          '& .expense-row': {
            backgroundColor: 'rgba(184, 168, 200, 0.01)',
            '&:hover': {
              backgroundColor: 'rgba(184, 168, 200, 0.02)',
            },
          },
          // Summary - Total Cheltuieli (rose-gray foarte subtil)
          '& .summary-expenses-row': {
            backgroundColor: 'rgba(184, 168, 200, 0.03)',
            borderLeft: '3px solid rgba(184, 168, 200, 0.25)',
            fontWeight: 600,
            '&:hover': {
              backgroundColor: 'rgba(184, 168, 200, 0.05)',
            },
          },
          // Summary - Buget Rămas (green foarte subtil)
          '& .summary-remaining-row': {
            backgroundColor: 'rgba(16, 185, 129, 0.03)',
            borderLeft: '3px solid rgba(16, 185, 129, 0.25)',
            fontWeight: 600,
            '&:hover': {
              backgroundColor: 'rgba(16, 185, 129, 0.05)',
            },
          },
        },
      },
    },
  },
});

// Draggable row component
const DraggableRow = (props) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: props.rowId,
  });

  const style = {
    ...props.style,
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 1000 : 'auto',
    opacity: isDragging ? 0.5 : 1,
  };

  const row = props.row;
  let className = '';
  
  if (row?.isSummaryExpenses) {
    className = 'summary-expenses-row';
  } else if (row?.isSummaryRemaining) {
    className = 'summary-remaining-row';
  } else if (row?.level === 0) {
    className = 'budget-row';
  } else {
    className = 'expense-row';
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes} className={className}>
      <GridRow {...props} className={className} />
    </div>
  );
};

export default function App() {
  const [rows, setRows] = useState([]);
  const [expandedRows, setExpandedRows] = useState({});
  const [activeId, setActiveId] = useState(null);
  const apiRef = useGridApiRef();

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const mapMonths = (item) => {
    const months = {};
    Object.keys(item).forEach(key => {
        if (key.startsWith('L')) {
            months[key] = item[key];
        }
    });
    return months;
  };

  useEffect(() => {
    const projectData = jsonData['Proiect 1'];
    if (!projectData || projectData.length === 0) return;

    const initialExpanded = {};

    const initialRows = projectData
      .slice(1)
      .filter(item => {
        const name = item['Nume proiect ABC'];
        return name && typeof name === 'string' && name.includes('Directe');
      })
      .map((item, index) => {
        const rowId = `row-${index}`;
        if (item.children && item.children.length > 0) {
          initialExpanded[rowId] = true;
        }
        const row = {
          id: rowId,
          name: item['Nume proiect ABC'],
          total: item['Column2'],
          originalIndex: index,
          level: 0,
          children: item.children ? item.children.map((child, cIndex) => ({
            id: `row-${index}-child-${cIndex}`,
            name: child['Nume proiect ABC'],
            total: child['Column2'],
            level: 1,
            ...mapMonths(child)
          })) : []
        };
        return { ...row, ...mapMonths(item) };
      });
    
    setRows(initialRows);
    setExpandedRows(initialExpanded);
  }, []);

  const flattenedRows = useMemo(() => {
    const flatten = (data, parentPrefix = '') => {
      let result = [];
      data.forEach((row, index) => {
        const currentNumber = parentPrefix ? `${parentPrefix}.${index + 1}` : `${index + 1}`;
        
        const displayRow = {
          ...row,
          displayName: `${currentNumber}. ${row.name}`,
        };
        result.push(displayRow);
        
        if (row.children && row.children.length > 0 && expandedRows[row.id]) {
          row.children.forEach((child, cIndex) => {
            const childNumber = `${currentNumber}.${cIndex + 1}`;
            result.push({
              ...child,
              displayName: `${childNumber}. ${child.name}`,
            });
          });
          
          let totalExpenses = 0;
          row.children.forEach(child => {
            totalExpenses += parseFloat(child.total) || 0;
          });
          
          // Total Cheltuieli
          const expensesRow = {
            id: `${row.id}-summary-expenses`,
            displayName: 'TOTAL CHELTUIELI',
            total: totalExpenses,
            level: 2,
            isSummaryExpenses: true,
            isNonEditable: true,
          };
          
          const monthlyTotals = {};
          row.children.forEach(child => {
            Object.keys(child).forEach(key => {
              if (key.startsWith('L')) {
                monthlyTotals[key] = (monthlyTotals[key] || 0) + (parseFloat(child[key]) || 0);
              }
            });
          });
          Object.assign(expensesRow, monthlyTotals);
          result.push(expensesRow);
          
          // Buget Rămas
          const mainBudget = parseFloat(row.total) || 0;
          const remainingBudget = mainBudget - totalExpenses;
          
          const remainingRow = {
            id: `${row.id}-summary-remaining`,
            displayName: 'BUGET RĂMAS',
            total: remainingBudget,
            level: 2,
            isSummaryRemaining: true,
            isNonEditable: true,
          };
          
          result.push(remainingRow);
        }
      });
      return result;
    };
    return flatten(rows);
  }, [rows, expandedRows]);

  const stats = useMemo(() => {
    const totalBudget = rows.reduce((sum, row) => sum + (parseFloat(row.total) || 0), 0);
    const totalItems = rows.length;
    
    return {
      totalBudget: totalBudget.toLocaleString('ro-RO', { minimumFractionDigits: 0, maximumFractionDigits: 0 }),
      totalItems,
    };
  }, [rows]);

  const handleExpandClick = (id) => {
    setExpandedRows(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      setRows((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        
        if (oldIndex !== -1 && newIndex !== -1 && items[oldIndex].level === 0 && items[newIndex].level === 0) {
           return arrayMove(items, oldIndex, newIndex);
        }
        return items;
      });
    }
    setActiveId(null);
  };

  const columns = useMemo(() => {
    const projectData = jsonData['Proiect 1'];
    const headerMapping = projectData ? projectData[0] : {};

    const cols = [
      // DRAG HANDLE - First column
      {
        field: 'actions',
        headerName: '',
        width: 50,
        sortable: false,
        disableColumnMenu: true,
        renderCell: (params) => {
          const isTopLevel = params.row.level === 0;
          const isSummary = params.row.isSummaryExpenses || params.row.isSummaryRemaining;
          if (!isTopLevel || isSummary) return null;

          const { listeners } = useSortable({ id: params.row.id });
          
          return (
            <Box 
              sx={{ 
                display: 'flex', 
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                width: '100%',
                cursor: 'grab',
                color: '#666666',
                '&:hover': {
                  color: '#3b82f6',
                },
                '&:active': {
                  cursor: 'grabbing',
                }
              }} 
              {...listeners}
            >
              <DragIndicator fontSize="small" />
            </Box>
          );
        }
      },
      // EXPAND/COLLAPSE - Second column
      {
        field: 'expand',
        headerName: '',
        width: 50,
        sortable: false,
        disableColumnMenu: true,
        renderCell: (params) => {
          const hasChildren = params.row.children && params.row.children.length > 0;
          const isSummary = params.row.isSummaryExpenses || params.row.isSummaryRemaining;
          
          if (!hasChildren || isSummary) return null;

          const isExpanded = expandedRows[params.row.id];
          
          return (
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', width: '100%' }}>
              <IconButton 
                size="small" 
                onClick={() => handleExpandClick(params.row.id)} 
                sx={{ 
                  color: '#666666',
                  padding: '4px',
                  '&:hover': {
                    color: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                  }
                }}
              >
                {isExpanded ? <Remove fontSize="small" /> : <Add fontSize="small" />}
              </IconButton>
            </Box>
          );
        }
      },
      // Name Column (THIRD)
      {
        field: 'displayName',
        headerName: 'Activitate / Linie Buget',
        width: 450,
        editable: false,
        sortable: false,
        renderCell: (params) => {
          const isSummary = params.row.isSummaryExpenses || params.row.isSummaryRemaining;
          const isMainBudget = params.row.level === 0;
          const isExpense = params.row.level === 1;
          const indentLevel = params.row.level;
          
          return (
            <Box sx={{ 
              pl: indentLevel * 4,
              fontWeight: isSummary ? 700 : (isMainBudget ? 600 : 400),
              color: isSummary ? '#cccccc' : (isMainBudget ? '#ffffff' : '#999999'),
              fontSize: isSummary ? '0.875rem' : (isMainBudget ? '0.875rem' : '0.8125rem'),
            }}>
              {params.value}
            </Box>
          );
        }
      },
      // TYPE COLUMN (FOURTH) - Badge display
      {
        field: 'type',
        headerName: 'Tip',
        width: 120,
        editable: false,
        sortable: false,
        renderCell: (params) => {
          const isSummary = params.row.isSummaryExpenses || params.row.isSummaryRemaining;
          const isMainBudget = params.row.level === 0;
          
          if (isSummary) return null;
          
          return (
            <Chip
              label={isMainBudget ? 'Buget' : 'Cheltuială'}
              size="small"
              sx={{
                height: '20px',
                fontSize: '0.7rem',
                fontWeight: 600,
                backgroundColor: isMainBudget ? 'rgba(59, 130, 246, 0.1)' : 'rgba(184, 168, 200, 0.1)',
                color: isMainBudget ? '#3b82f6' : '#b8a8c8',
                border: `1px solid ${isMainBudget ? 'rgba(59, 130, 246, 0.3)' : 'rgba(184, 168, 200, 0.3)'}`,
                '& .MuiChip-label': {
                  px: 1,
                }
              }}
            />
          );
        }
      },
      // Total Column
      { 
        field: 'total', 
        headerName: 'Total (LEI)', 
        width: 140, 
        type: 'number', 
        editable: true, 
        sortable: false,
        align: 'right',
        renderCell: (params) => {
          const isSummary = params.row.isSummaryExpenses || params.row.isSummaryRemaining;
          
          return (
            <Box sx={{ 
              fontWeight: isSummary ? 700 : 500,
              color: params.row.isSummaryExpenses ? '#b19ddb' : (params.row.isSummaryRemaining ? '#7fb89e' : '#ffffff'),
              fontSize: '0.875rem',
            }}>
              {params.value?.toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Box>
          );
        },
      },
    ];

    // Month columns
    Object.keys(headerMapping).forEach(key => {
      if (key.startsWith('L') && !isNaN(parseInt(key.substring(1)))) {
        cols.push({
          field: key,
          headerName: headerMapping[key],
          width: 100,
          type: 'number',
          editable: true,
          sortable: false,
          align: 'right',
          headerAlign: 'right',
          renderCell: (params) => (
            <Box sx={{ 
              fontSize: '0.875rem',
              color: '#888888',
            }}>
              {params.value?.toLocaleString('ro-RO')}
            </Box>
          ),
        });
      }
    });
    
    cols.sort((a, b) => {
      if (a.field.startsWith('L') && b.field.startsWith('L')) {
        return parseInt(a.field.substring(1)) - parseInt(b.field.substring(1));
      }
      return 0;
    });

    return cols;
  }, [rows, expandedRows]);

  const topLevelRowIds = useMemo(() => rows.map(r => r.id), [rows]);

  return (
    <ThemeProvider theme={vercelTheme}>
      <CssBaseline />
      <Box 
        sx={{ 
          minHeight: '100vh', 
          width: '100%',
          backgroundColor: '#000000',
          p: 4,
        }}
      >
        {/* Header */}
        <Box sx={{ mb: 3 }}>
          <Box sx={{ 
            fontSize: '1.5rem', 
            fontWeight: 600,
            color: '#ffffff',
            mb: 0.5,
          }}>
            Gestiune Bugete Proiect
          </Box>
          <Box sx={{ color: '#666666', fontSize: '0.875rem', mb: 3 }}>
            Perioada 01.01.2025 - 31.05.2025
          </Box>

          {/* Minimal Metrics */}
          <Stack direction="row" spacing={2}>
            <Box sx={{ 
              flex: 1,
              p: 2.5,
              borderRadius: '8px',
              backgroundColor: '#0a0a0a',
              border: '1px solid #1a1a1a',
            }}>
              <Box sx={{ color: '#666666', fontSize: '0.75rem', mb: 1 }}>
                BUGET TOTAL
              </Box>
              <Box sx={{ 
                fontSize: '1.75rem', 
                fontWeight: 600, 
                color: '#ffffff',
              }}>
                {stats.totalBudget} LEI
              </Box>
            </Box>

            <Box sx={{ 
              flex: 1,
              p: 2.5,
              borderRadius: '8px',
              backgroundColor: '#0a0a0a',
              border: '1px solid #1a1a1a',
            }}>
              <Box sx={{ color: '#666666', fontSize: '0.75rem', mb: 1 }}>
                CHELTUIELI
              </Box>
              <Box sx={{ 
                fontSize: '1.75rem', 
                fontWeight: 600, 
                color: '#9d8bb8',
              }}>
                {(() => {
                  let totalExpenses = 0;
                  rows.forEach(row => {
                    if (row.children && row.children.length > 0) {
                      row.children.forEach(child => {
                        totalExpenses += parseFloat(child.total) || 0;
                      });
                    }
                  });
                  return totalExpenses.toLocaleString('ro-RO', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
                })()} LEI
              </Box>
            </Box>

            <Box sx={{ 
              flex: 1,
              p: 2.5,
              borderRadius: '8px',
              backgroundColor: '#0a0a0a',
              border: '1px solid #1a1a1a',
            }}>
              <Box sx={{ color: '#666666', fontSize: '0.75rem', mb: 1 }}>
                BUGET RĂMAS
              </Box>
              <Box sx={{ 
                fontSize: '1.75rem', 
                fontWeight: 600, 
                color: '#7fb89e',
              }}>
                {(() => {
                  const totalBudget = rows.reduce((sum, row) => sum + (parseFloat(row.total) || 0), 0);
                  let totalExpenses = 0;
                  rows.forEach(row => {
                    if (row.children && row.children.length > 0) {
                      row.children.forEach(child => {
                        totalExpenses += parseFloat(child.total) || 0;
                      });
                    }
                  });
                  const remaining = totalBudget - totalExpenses;
                  return remaining.toLocaleString('ro-RO', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
                })()} LEI
              </Box>
            </Box>
          </Stack>
        </Box>

        {/* Data Grid */}
        <Box sx={{ 
          height: 'calc(100vh - 260px)',
          borderRadius: '8px',
          overflow: 'hidden',
        }}>
          <DndContext 
            sensors={sensors} 
            collisionDetection={closestCenter} 
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={topLevelRowIds} strategy={verticalListSortingStrategy}>
              <DataGrid
                rows={flattenedRows}
                columns={columns}
                apiRef={apiRef}
                getRowClassName={(params) => {
                  if (params.row.isSummaryExpenses) return 'summary-expenses-row';
                  if (params.row.isSummaryRemaining) return 'summary-remaining-row';
                  return params.row.level === 0 ? 'budget-row' : 'expense-row';
                }}
                isCellEditable={(params) => 
                  params.row.level === 0 && !params.row.isSummaryExpenses && !params.row.isSummaryRemaining
                }
                initialState={{
                  pagination: {
                    paginationModel: {
                      pageSize: 50,
                    },
                  },
                }}
                pageSizeOptions={[20, 50, 100]}
                disableRowSelectionOnClick
                disableColumnMenu
                rowHeight={40}
                slots={{
                  row: DraggableRow,
                }}
              />
            </SortableContext>
            <DragOverlay>
              {activeId ? (
                <Box 
                  sx={{ 
                    p: 1.5, 
                    bgcolor: '#0a0a0a',
                    color: '#ffffff', 
                    borderRadius: '8px',
                    border: '1px solid #1a1a1a',
                    fontSize: '0.875rem',
                  }}
                >
                  Mutare...
                </Box>
              ) : null}
            </DragOverlay>
          </DndContext>
        </Box>
      </Box>
    </ThemeProvider>
  );
}