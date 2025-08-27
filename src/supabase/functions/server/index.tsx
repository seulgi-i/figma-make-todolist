import { Hono } from 'npm:hono'
import { cors } from 'npm:hono/cors'
import { logger } from 'npm:hono/logger'
import { createClient } from 'npm:@supabase/supabase-js'
import * as kv from './kv_store.tsx'

const app = new Hono()

app.use('*', cors({
  origin: '*',
  allowHeaders: ['Content-Type', 'Authorization'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}))

app.use('*', logger(console.log))

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

// 회원가입
app.post('/make-server-6f213180/signup', async (c) => {
  try {
    const { email, password, name } = await c.req.json()
    
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    })

    if (error) {
      console.log(`Sign up error: ${error}`)
      return c.json({ error: error.message }, 400)
    }

    return c.json({ user: data.user })
  } catch (error) {
    console.log(`Sign up request error: ${error}`)
    return c.json({ error: 'Internal server error' }, 500)
  }
})

// 할 일 생성
app.post('/make-server-6f213180/todos', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken)
    
    if (!user?.id) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const { title, description, parentId } = await c.req.json()
    
    const todoId = crypto.randomUUID()
    const todo = {
      id: todoId,
      title,
      description: description || '',
      completed: false,
      parentId: parentId || null,
      userId: user.id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    await kv.set(`todo:${todoId}`, todo)
    
    // 사용자의 할 일 목록에 추가
    const userTodos = await kv.get(`user_todos:${user.id}`) || []
    userTodos.push(todoId)
    await kv.set(`user_todos:${user.id}`, userTodos)

    return c.json({ todo })
  } catch (error) {
    console.log(`Create todo error: ${error}`)
    return c.json({ error: 'Internal server error' }, 500)
  }
})

// 할 일 목록 조회
app.get('/make-server-6f213180/todos', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken)
    
    if (!user?.id) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const userTodos = await kv.get(`user_todos:${user.id}`) || []
    const todos = []
    
    for (const todoId of userTodos) {
      const todo = await kv.get(`todo:${todoId}`)
      if (todo) {
        todos.push(todo)
      }
    }

    return c.json({ todos })
  } catch (error) {
    console.log(`Get todos error: ${error}`)
    return c.json({ error: 'Internal server error' }, 500)
  }
})

// 할 일 수정
app.put('/make-server-6f213180/todos/:id', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken)
    
    if (!user?.id) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const todoId = c.req.param('id')
    const existingTodo = await kv.get(`todo:${todoId}`)
    
    if (!existingTodo || existingTodo.userId !== user.id) {
      return c.json({ error: 'Todo not found' }, 404)
    }

    const updates = await c.req.json()
    const updatedTodo = {
      ...existingTodo,
      ...updates,
      updatedAt: new Date().toISOString()
    }

    await kv.set(`todo:${todoId}`, updatedTodo)

    // 완료 상태가 변경되었을 때 일일 달성 업데이트
    if (updates.completed !== undefined && updates.completed !== existingTodo.completed) {
      const today = new Date().toISOString().split('T')[0]
      const dailyKey = `daily_progress:${user.id}:${today}`
      const dailyProgress = await kv.get(dailyKey) || { completed: 0, date: today }
      
      if (updates.completed) {
        dailyProgress.completed += 1
      } else {
        dailyProgress.completed = Math.max(0, dailyProgress.completed - 1)
      }
      
      await kv.set(dailyKey, dailyProgress)
    }

    return c.json({ todo: updatedTodo })
  } catch (error) {
    console.log(`Update todo error: ${error}`)
    return c.json({ error: 'Internal server error' }, 500)
  }
})

// 할 일 삭제
app.delete('/make-server-6f213180/todos/:id', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken)
    
    if (!user?.id) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const todoId = c.req.param('id')
    const existingTodo = await kv.get(`todo:${todoId}`)
    
    if (!existingTodo || existingTodo.userId !== user.id) {
      return c.json({ error: 'Todo not found' }, 404)
    }

    // 자식 할 일들도 함께 삭제
    const userTodos = await kv.get(`user_todos:${user.id}`) || []
    const allTodos = []
    
    for (const tid of userTodos) {
      const todo = await kv.get(`todo:${tid}`)
      if (todo) {
        allTodos.push(todo)
      }
    }

    const todoIdsToDelete = [todoId]
    const findChildTodos = (parentId) => {
      allTodos.forEach(todo => {
        if (todo.parentId === parentId) {
          todoIdsToDelete.push(todo.id)
          findChildTodos(todo.id)
        }
      })
    }
    findChildTodos(todoId)

    // 모든 할 일 삭제
    for (const id of todoIdsToDelete) {
      await kv.del(`todo:${id}`)
    }

    // 사용자의 할 일 목록에서 제거
    const updatedUserTodos = userTodos.filter(id => !todoIdsToDelete.includes(id))
    await kv.set(`user_todos:${user.id}`, updatedUserTodos)

    return c.json({ success: true })
  } catch (error) {
    console.log(`Delete todo error: ${error}`)
    return c.json({ error: 'Internal server error' }, 500)
  }
})

// 일일 달성 현황 조회
app.get('/make-server-6f213180/daily-progress', async (c) => {
  try {
    const accessToken = c.req.header('Authorization')?.split(' ')[1]
    const { data: { user }, error: authError } = await supabase.auth.getUser(accessToken)
    
    if (!user?.id) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const today = new Date().toISOString().split('T')[0]
    const dailyKey = `daily_progress:${user.id}:${today}`
    const dailyProgress = await kv.get(dailyKey) || { completed: 0, date: today }

    return c.json({ progress: dailyProgress })
  } catch (error) {
    console.log(`Get daily progress error: ${error}`)
    return c.json({ error: 'Internal server error' }, 500)
  }
})

Deno.serve(app.fetch)