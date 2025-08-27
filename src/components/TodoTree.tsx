import { useState, useEffect } from 'react'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Plus, Check, X } from 'lucide-react'
import { TodoItem } from './TodoItem'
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

interface TodoTreeProps {
  accessToken: string
  onProgressUpdate: () => void
}

export function TodoTree({ accessToken, onProgressUpdate }: TodoTreeProps) {
  const [todos, setTodos] = useState<Todo[]>([])
  const [fetchLoading, setFetchLoading] = useState(false)
  const [createLoading, setCreateLoading] = useState(false)
  const [newTodoTitle, setNewTodoTitle] = useState('')
  const [newTodoDescription, setNewTodoDescription] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)

  const fetchTodos = async () => {
    setFetchLoading(true)
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-6f213180/todos`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || '할 일 목록을 불러오는데 실패했습니다.')
      }

      const data = await response.json()
      setTodos(data.todos)
    } catch (error) {
      console.log('Fetch todos error:', error)
      alert('할 일 목록을 불러오는데 실패했습니다.')
    } finally {
      setFetchLoading(false)
    }
  }

  const createTodo = async () => {
    if (!newTodoTitle.trim()) return

    setCreateLoading(true)
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-6f213180/todos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          title: newTodoTitle.trim(),
          description: newTodoDescription.trim(),
          parentId: null // 최상위 할 일만 추가
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || '할 일 생성에 실패했습니다.')
      }

      setNewTodoTitle('')
      setNewTodoDescription('')
      setShowAddForm(false)
      await fetchTodos()
      onProgressUpdate()
    } catch (error) {
      console.log('Create todo error:', error)
      alert('할 일 생성에 실패했습니다.')
    } finally {
      setCreateLoading(false)
    }
  }

  const handleUpdate = async () => {
    await fetchTodos()
    onProgressUpdate()
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      createTodo()
    }
  }

  // 트리 구조 구축 함수
  const buildTodoTree = (todos: Todo[]): Todo[] => {
    const todoMap = new Map<string, Todo>()
    
    // 모든 할 일을 맵에 추가하고 children 배열 초기화
    todos.forEach(todo => {
      todoMap.set(todo.id, { ...todo, children: [] })
    })
    
    const rootTodos: Todo[] = []
    
    // 부모-자식 관계 구성
    todos.forEach(todo => {
      if (todo.parentId) {
        const parent = todoMap.get(todo.parentId)
        const child = todoMap.get(todo.id)
        if (parent && child) {
          parent.children = parent.children || []
          parent.children.push(child)
        }
      } else {
        const rootTodo = todoMap.get(todo.id)
        if (rootTodo) {
          rootTodos.push(rootTodo)
        }
      }
    })
    
    return rootTodos
  }

  useEffect(() => {
    fetchTodos()
  }, [])

  // 트리 구조로 변환된 할 일들
  const todoTree = buildTodoTree(todos)

  if (fetchLoading && todos.length === 0) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="p-8 text-center text-gray-500">
            할 일 목록을 불러오는 중...
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* 최상위 할 일 추가 버튼 */}
      {!showAddForm ? (
        <Card className="border-dashed">
          <CardContent className="p-4">
            <Button 
              onClick={() => setShowAddForm(true)}
              variant="ghost" 
              className="w-full h-auto p-4 flex items-center gap-2 text-gray-600 hover:text-gray-900"
            >
              <Plus className="h-5 w-5" />
              <span>새 할 일 추가</span>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              새 할 일 추가
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              value={newTodoTitle}
              onChange={(e) => setNewTodoTitle(e.target.value)}
              placeholder="할 일 제목을 입력하세요"
              onKeyPress={handleKeyPress}
              autoFocus
            />
            <Input
              value={newTodoDescription}
              onChange={(e) => setNewTodoDescription(e.target.value)}
              placeholder="설명 (선택사항)"
              onKeyPress={handleKeyPress}
            />
            <div className="flex gap-2">
              <Button 
                onClick={createTodo} 
                disabled={createLoading || !newTodoTitle.trim()}
              >
                <Check className="h-4 w-4 mr-1" />
                {createLoading ? '추가 중...' : '할 일 추가'}
              </Button>
              <Button 
                variant="outline" 
                onClick={() => {
                  setShowAddForm(false)
                  setNewTodoTitle('')
                  setNewTodoDescription('')
                }}
                disabled={createLoading}
              >
                <X className="h-4 w-4 mr-1" />
                취소
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 할 일 목록 */}
      <div className="space-y-4">
        {todoTree.map(todo => (
          <TodoItem
            key={todo.id}
            todo={todo}
            accessToken={accessToken}
            onUpdate={handleUpdate}
            children={todo.children || []}
          />
        ))}
        
        {todoTree.length === 0 && !fetchLoading && !showAddForm && (
          <Card>
            <CardContent className="p-8 text-center text-gray-500">
              아직 할 일이 없습니다. 새 할 일을 추가해보세요!
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}