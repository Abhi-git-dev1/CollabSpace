import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  useDroppable,
  closestCorners,
} from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AvatarGroup } from '../ui/Avatar';
import { PriorityBadge } from '../ui/Badge';
import { getDeadlineMeta } from '../../utils/formatters';
import {
  Plus,
  CheckSquare,
  MessageSquare,
  Calendar,
  MoreHorizontal,
  Trash2,
  Pencil,
  Check,
  X,
} from 'lucide-react';

function TaskCard({ task, onClick, isOverlay = false }) {
  const checklistTotal = task.checklist?.length || 0;
  const checklistDone = task.checklist?.filter((c) => c.completed).length || 0;
  const deadlineMeta = getDeadlineMeta(task.deadline, task.status);

  return (
    <div
      onClick={onClick}
      className={`group cursor-pointer rounded-xl border border-gray-200/80 bg-white p-3.5 transition-all duration-150 ${
        isOverlay
          ? 'rotate-1 shadow-elevated ring-2 ring-accent-500/20'
          : 'shadow-card hover:border-gray-300 hover:shadow-md'
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-medium text-gray-400">{task.taskCode}</span>
        <PriorityBadge priority={task.priority} />
      </div>

      <h4 className="text-sm font-medium leading-snug text-gray-900 group-hover:text-accent-700">
        {task.title}
      </h4>

      {task.tags?.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1">
          {task.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-2.5">
        <div className="flex items-center gap-2.5 text-[11px] text-gray-500">
          {checklistTotal > 0 && (
            <span
              className={`inline-flex items-center gap-1 ${
                checklistDone === checklistTotal ? 'text-emerald-600 font-medium' : ''
              }`}
            >
              <CheckSquare className="h-3 w-3" />
              {checklistDone}/{checklistTotal}
            </span>
          )}
          {task.commentCount > 0 && (
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="h-3 w-3" />
              {task.commentCount}
            </span>
          )}
          {task.deadline && (
            <span
              className={`inline-flex items-center gap-1 ${
                deadlineMeta.tone === 'danger'
                  ? 'font-medium text-red-600'
                  : deadlineMeta.tone === 'warning'
                  ? 'font-medium text-amber-600'
                  : ''
              }`}
            >
              <Calendar className="h-3 w-3" />
              {deadlineMeta.label}
            </span>
          )}
        </div>

        <AvatarGroup users={task.assignees || []} max={2} size="xs" />
      </div>
    </div>
  );
}

function SortableTaskCard({ task, onOpenTask }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task._id,
    data: { type: 'task', task },
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <TaskCard task={task} onClick={() => onOpenTask(task._id)} />
    </div>
  );
}

function KanbanColumn({
  column,
  tasks,
  onAddTask,
  onOpenTask,
  onRenameColumn,
  onDeleteColumn,
  canDeleteColumn,
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `col-${column.id}`,
    data: { type: 'column', columnId: column.id },
  });

  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState(column.title);

  const commitRename = () => {
    setEditing(false);
    if (titleDraft.trim() && titleDraft.trim() !== column.title) {
      onRenameColumn(column.id, titleDraft.trim());
    } else {
      setTitleDraft(column.title);
    }
  };

  return (
    <div
      ref={setNodeRef}
      className={`flex w-72 shrink-0 flex-col rounded-2xl border transition-colors ${
        isOver ? 'border-accent-400 bg-accent-50/30' : 'border-gray-200/70 bg-gray-100/60'
      }`}
    >
      <div className="flex items-center justify-between px-3.5 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: column.color || '#6B7280' }}
          />
          {editing ? (
            <div className="flex items-center gap-1">
              <input
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRename();
                  if (e.key === 'Escape') {
                    setTitleDraft(column.title);
                    setEditing(false);
                  }
                }}
                onBlur={commitRename}
                className="w-32 rounded border border-accent-400 bg-white px-1.5 py-0.5 text-xs font-semibold text-gray-900 focus:outline-none"
                autoFocus
              />
              <button type="button" onClick={commitRename} className="text-emerald-600">
                <Check className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <h3 className="truncate text-xs font-semibold uppercase tracking-wider text-gray-700">
              {column.title}
            </h3>
          )}
          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-gray-500 shadow-sm">
            {tasks.length}
          </span>
        </div>

        <div className="relative flex items-center gap-1">
          <button
            type="button"
            onClick={() => onAddTask(column.id)}
            title={`Add task to ${column.title}`}
            className="rounded-lg p-1 text-gray-500 transition-colors hover:bg-white hover:text-gray-900"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="rounded-lg p-1 text-gray-400 transition-colors hover:bg-white hover:text-gray-700"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {menuOpen && (
            <div
              onMouseLeave={() => setMenuOpen(false)}
              className="absolute right-0 top-8 z-20 w-40 rounded-xl border border-gray-200 bg-white py-1 shadow-elevated"
            >
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setEditing(true);
                }}
                className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-gray-700 hover:bg-gray-50"
              >
                <Pencil className="h-3.5 w-3.5" />
                Rename column
              </button>
              {canDeleteColumn && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onDeleteColumn(column.id);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete column
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2.5 px-2.5 pb-3 min-h-[140px]">
        <SortableContext items={tasks.map((t) => t._id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <SortableTaskCard key={task._id} task={task} onOpenTask={onOpenTask} />
          ))}
        </SortableContext>

        {tasks.length === 0 && (
          <button
            type="button"
            onClick={() => onAddTask(column.id)}
            className="flex h-20 items-center justify-center rounded-xl border border-dashed border-gray-300/80 text-xs text-gray-400 transition-colors hover:border-accent-300 hover:bg-white/60 hover:text-accent-600"
          >
            + Add task
          </button>
        )}
      </div>
    </div>
  );
}

export default function KanbanBoard({
  columns = [],
  tasks = [],
  onMoveTask,
  onAddTask,
  onOpenTask,
  onUpdateColumns,
}) {
  const [activeTask, setActiveTask] = useState(null);
  const [addingColumn, setAddingColumn] = useState(false);
  const [newColTitle, setNewColTitle] = useState('');
  const [newColColor, setNewColColor] = useState('#4F46E5');

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  );

  const handleDragStart = (event) => {
    const task = tasks.find((t) => t._id === event.active.id);
    if (task) setActiveTask(task);
  };

  const handleDragEnd = (event) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const draggedTask = tasks.find((t) => t._id === active.id);
    if (!draggedTask) return;

    let targetStatus = draggedTask.status;

    if (String(over.id).startsWith('col-')) {
      targetStatus = String(over.id).replace('col-', '');
    } else {
      const overTask = tasks.find((t) => t._id === over.id);
      if (overTask) {
        targetStatus = overTask.status;
      }
    }

    if (targetStatus !== draggedTask.status || active.id !== over.id) {
      const columnTasks = tasks.filter((t) => t.status === targetStatus && t._id !== draggedTask._id);
      const overIdx = columnTasks.findIndex((t) => t._id === over.id);
      const newPosition = overIdx >= 0 ? overIdx : columnTasks.length;
      onMoveTask(draggedTask._id, targetStatus, newPosition);
    }
  };

  const handleCreateColumn = (e) => {
    e.preventDefault();
    if (!newColTitle.trim()) return;
    const id = newColTitle
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '') || `col_${Date.now()}`;

    const uniqueId = columns.some((c) => c.id === id) ? `${id}_${Date.now().toString().slice(-3)}` : id;
    const nextCols = [
      ...columns,
      { id: uniqueId, title: newColTitle.trim(), color: newColColor, order: columns.length },
    ];
    onUpdateColumns(nextCols);
    setNewColTitle('');
    setAddingColumn(false);
  };

  const handleRenameColumn = (colId, title) => {
    const nextCols = columns.map((c) => (c.id === colId ? { ...c, title } : c));
    onUpdateColumns(nextCols);
  };

  const handleDeleteColumn = (colId) => {
    if (columns.length <= 1) return;
    const nextCols = columns.filter((c) => c.id !== colId);
    onUpdateColumns(nextCols, nextCols[0].id);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex items-start gap-4 overflow-x-auto pb-4">
        {columns.map((col) => {
          const colTasks = tasks
            .filter((t) => t.status === col.id)
            .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

          return (
            <KanbanColumn
              key={col.id}
              column={col}
              tasks={colTasks}
              onAddTask={onAddTask}
              onOpenTask={onOpenTask}
              onRenameColumn={handleRenameColumn}
              onDeleteColumn={handleDeleteColumn}
              canDeleteColumn={columns.length > 1}
            />
          );
        })}

        {/* Add Custom Column */}
        <div className="w-64 shrink-0">
          {addingColumn ? (
            <form
              onSubmit={handleCreateColumn}
              className="rounded-2xl border border-gray-200 bg-white p-3 shadow-card space-y-2.5"
            >
              <input
                type="text"
                value={newColTitle}
                onChange={(e) => setNewColTitle(e.target.value)}
                placeholder="Column name (e.g., QA)"
                className="input-field py-1.5 text-xs"
                autoFocus
              />
              <div className="flex items-center gap-1.5">
                {['#6B7280', '#4F46E5', '#0F766E', '#D97706', '#059669', '#DC2626'].map((clr) => (
                  <button
                    key={clr}
                    type="button"
                    onClick={() => setNewColColor(clr)}
                    style={{ backgroundColor: clr }}
                    className={`h-4 w-4 rounded-full transition-transform ${
                      newColColor === clr ? 'scale-125 ring-2 ring-gray-300' : ''
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center justify-end gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => setAddingColumn(false)}
                  className="btn-ghost py-1 px-2 text-xs"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <button type="submit" className="btn-primary py-1 px-2.5 text-xs">
                  Add column
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAddingColumn(true)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-gray-300 bg-white/50 py-3 text-xs font-medium text-gray-500 transition-colors hover:border-gray-400 hover:bg-white hover:text-gray-800"
            >
              <Plus className="h-4 w-4" />
              Add column
            </button>
          )}
        </div>
      </div>

      <DragOverlay>
        {activeTask ? <TaskCard task={activeTask} isOverlay /> : null}
      </DragOverlay>
    </DndContext>
  );
}
