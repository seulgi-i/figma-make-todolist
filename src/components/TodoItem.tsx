import { useState } from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Checkbox } from './ui/checkbox'
import { Trash2, Edit2, Plus, ChevronRight, ChevronDown, X, Check } from 'lucide-react'
import { Card, CardContent } from './ui/card'
import { projectId } from '../utils/supabase/info'

interface Todo {
  id: string
  title: string
  description: string
  completed: boolean
  parentId: string | null
  userId: string
  createdAt: string
  updatedAt: string
  children?: Todo[]
}

interface TodoItemProps {
  todo: Todo
  accessToken: string
  onUpdate: () => void
  children?: Todo[]
  level?: number
}

export function TodoItem({ 
  todo, 
  accessToken, 
  onUpdate, 
  children = [], 
  level = 0 
}: TodoItemProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(todo.title)
  const [editDescription, setEditDescription] = useState(todo.description)
  const [isExpanded, setIsExpanded] = useState(true)
  
  // 하위 할 일 추가 상태
  const [showAddChild, setShowAddChild] = useState(false)
  const [newChildTitle, setNewChildTitle] = useState('')
  const [newChildDescription, setNewChildDescription] = useState('')
  
  // 개별 로딩 상태들
  const [checkLoading, setCheckLoading] = useState(false)
  const [updateLoading, setUpdateLoading] = useState(false)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [addChildLoading, setAddChildLoading] = useState(false)

  const handleToggleComplete = async () => {
    setCheckLoading(true)
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-6f213180/todos/${todo.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({ completed: !todo.completed })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || '할 일 업데이트에 실패했습니다.')
      }

      onUpdate()
    } catch (error) {
      console.log('Toggle complete error:', error)
      alert('할 일 상태 변경에 실패했습니다.')
    } finally {
      setCheckLoading(false)
    }
  }

  const handleUpdate = async () => {
    if (!editTitle.trim()) return

    setUpdateLoading(true)
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-6f213180/todos/${todo.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({ 
          title: editTitle.trim(), 
          description: editDescription.trim() 
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || '할 일 수정에 실패했습니다.')
      }

      setIsEditing(false)
      onUpdate()
    } catch (error) {
      console.log('Update todo error:', error)
      alert('할 일 수정에 실패했습니다.')
    } finally {
      setUpdateLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm('이 할 일과 하위 할 일들을 모두 삭제하시겠습니까?')) {
      return
    }

    setDeleteLoading(true)
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-6f213180/todos/${todo.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || '할 일 삭제에 실패했습니다.')
      }

      onUpdate()
    } catch (error) {
      console.log('Delete todo error:', error)
      alert('할 일 삭제에 실패했습니다.')
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleAddChild = async () => {
    if (!newChildTitle.trim()) return

    setAddChildLoading(true)
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-6f213180/todos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          title: newChildTitle.trim(),
          description: newChildDescription.trim(),
          parentId: todo.id
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || '하위 할 일 생성에 실패했습니다.')
      }

      setNewChildTitle('')
      setNewChildDescription('')
      setShowAddChild(false)
      setIsExpanded(true) // 하위 할 일 추가 후 자동으로 확장
      onUpdate()
    } catch (error) {
      console.log('Add child todo error:', error)
      alert('하위 할 일 생성에 실패했습니다.')
    } finally {
      setAddChildLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent, action: 'update' | 'addChild') => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      if (action === 'update') {
        handleUpdate()
      } else if (action === 'addChild') {
        handleAddChild()
      }
    }
  }

  return (
    <div className="space-y-2">
      <Card className={`${todo.completed ? 'opacity-75' : ''}`}>
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="flex items-center gap-2 flex-shrink-0">
              {children.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="p-1 h-6 w-6"
                >
                  {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                </Button>
              )}
              <Checkbox
                checked={todo.completed}
                onCheckedChange={handleToggleComplete}
                disabled={checkLoading}
              />
            </div>
            
            <div className="flex-1 min-w-0">
              {isEditing ? (
                <div className="space-y-2">
                  <Input
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onKeyPress={(e) => handleKeyPress(e, 'update')}
                    placeholder="할 일 제목"
                    autoFocus
                  />
                  <Input
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    onKeyPress={(e) => handleKeyPress(e, 'update')}
                    placeholder="설명 (선택사항)"
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleUpdate} disabled={updateLoading}>
                      <Check className="h-4 w-4 mr-1" />
                      {updateLoading ? '수정 중...' : '저장'}
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => {
                        setIsEditing(false)
                        setEditTitle(todo.title)
                        setEditDescription(todo.description)
                      }}
                      disabled={updateLoading}
                    >
                      <X className="h-4 w-4 mr-1" />
                      취소
                    </Button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className={`${todo.completed ? 'line-through text-gray-500' : ''}`}>
                    <p className="font-medium">{todo.title}</p>
                    {todo.description && (
                      <p className="text-sm text-gray-600 mt-1">{todo.description}</p>
                    )}
                  </div>
                </div>
              )}
            </div>
            
            {!isEditing && (
              <div className="flex gap-1 flex-shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAddChild(!showAddChild)}
                  className="p-2 h-8 w-8"
                  title="하위 할 일 추가"
                >
                  <Plus className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsEditing(true)
                    setEditTitle(todo.title)
                    setEditDescription(todo.description)
                  }}
                  className="p-2 h-8 w-8"
                  title="수정"
                >
                  <Edit2 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleDelete}
                  className="p-2 h-8 w-8 text-red-500 hover:text-red-700"
                  title="삭제"
                  disabled={deleteLoading}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 하위 할 일 추가 폼 */}
      {showAddChild && (
        <div className="ml-6 border-l-2 border-gray-200 pl-4">
          <Card className="border-dashed">
            <CardContent className="p-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Plus className="h-4 w-4" />
                  <span>하위 할 일 추가</span>
                </div>
                <Input
                  value={newChildTitle}
                  onChange={(e) => setNewChildTitle(e.target.value)}
                  onKeyPress={(e) => handleKeyPress(e, 'addChild')}
                  placeholder="하위 할 일 제목을 입력하세요"
                  autoFocus
                />
                <Input
                  value={newChildDescription}
                  onChange={(e) => setNewChildDescription(e.target.value)}
                  onKeyPress={(e) => handleKeyPress(e, 'addChild')}
                  placeholder="설명 (선택사항)"
                />
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    onClick={handleAddChild} 
                    disabled={addChildLoading || !newChildTitle.trim()}
                  >
                    <Check className="h-4 w-4 mr-1" />
                    {addChildLoading ? '추가 중...' : '추가'}
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    onClick={() => {
                      setShowAddChild(false)
                      setNewChildTitle('')
                      setNewChildDescription('')
                    }}
                    disabled={addChildLoading}
                  >
                    <X className="h-4 w-4 mr-1" />
                    취소
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
      
      {/* 자식 할 일들 */}
      {children.length > 0 && isExpanded && (
        <div className="ml-6 space-y-2 border-l-2 border-gray-200 pl-4">
          {children.map(child => (
            <TodoItem
              key={child.id}
              todo={child}
              accessToken={accessToken}
              onUpdate={onUpdate}
              children={child.children || []}
              level={level + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}