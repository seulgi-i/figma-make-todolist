import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { CheckCircle } from 'lucide-react'
import { projectId } from '../utils/supabase/info'

interface DailyProgressProps {
  accessToken: string
}

interface DailyProgressData {
  completed: number
  date: string
}

export function DailyProgress({ accessToken }: DailyProgressProps) {
  const [progress, setProgress] = useState<DailyProgressData | null>(null)
  const [loading, setLoading] = useState(false)

  const fetchDailyProgress = async () => {
    setLoading(true)
    try {
      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-6f213180/daily-progress`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || '일일 달성 현황을 불러오는데 실패했습니다.')
      }

      const data = await response.json()
      setProgress(data.progress)
    } catch (error) {
      console.log('Fetch daily progress error:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDailyProgress()
  }, [accessToken])

  // 외부에서 호출할 수 있도록 함수 노출
  useEffect(() => {
    // 컴포넌트가 마운트될 때 전역에 업데이트 함수 등록
    window.updateDailyProgress = fetchDailyProgress
    
    return () => {
      delete window.updateDailyProgress
    }
  }, [])

  const today = new Date().toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long'
  })

  if (loading && !progress) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-gray-500">
            로딩 중...
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-gradient-to-r from-blue-50 to-indigo-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-blue-700">
          <CheckCircle className="h-5 w-5" />
          오늘의 달성
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="text-sm text-gray-600">
            {today}
          </div>
          <div className="flex items-center gap-4">
            <div className="text-3xl font-bold text-blue-600">
              {progress?.completed || 0}
            </div>
            <div className="text-gray-600">
              개의 할 일을 완료했습니다
            </div>
          </div>
          {(progress?.completed || 0) > 0 && (
            <div className="text-sm text-green-600">
              🎉 오늘도 수고하셨습니다!
            </div>
          )}
          {(progress?.completed || 0) === 0 && (
            <div className="text-sm text-gray-500">
              첫 할 일을 완료해보세요!
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// 전역 타입 선언
declare global {
  interface Window {
    updateDailyProgress?: () => void
  }
}