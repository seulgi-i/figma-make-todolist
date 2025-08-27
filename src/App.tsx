import { useState, useEffect } from "react";
import { AuthForm } from "./components/AuthForm";
import { TodoTree } from "./components/TodoTree";
import { DailyProgress } from "./components/DailyProgress";
import { Button } from "./components/ui/button";
import { LogOut, User } from "lucide-react";
import { supabase } from "./utils/supabase/client";

interface User {
  id: string;
  email: string;
  user_metadata: {
    name?: string;
  };
}

export default function App() {
  const [accessToken, setAccessToken] = useState<string | null>(
    null,
  );
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const checkExistingSession = async () => {
    try {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (error) {
        console.log("Session check error:", error);
        return;
      }

      if (session?.access_token && session?.user) {
        setAccessToken(session.access_token);
        setUser(session.user as User);
      }
    } catch (error) {
      console.log("Session check error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAuthSuccess = (token: string, userData: User) => {
    setAccessToken(token);
    setUser(userData);
  };

  const handleSignOut = async () => {
    try {
      await supabase.auth.signOut();
      setAccessToken(null);
      setUser(null);
    } catch (error) {
      console.log("Sign out error:", error);
    }
  };

  const handleProgressUpdate = () => {
    // DailyProgress 컴포넌트의 업데이트 함수 호출
    if (window.updateDailyProgress) {
      window.updateDailyProgress();
    }
  };

  useEffect(() => {
    checkExistingSession();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">로딩 중...</div>
      </div>
    );
  }

  if (!accessToken || !user) {
    return <AuthForm onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">
                투두리스트
              </h1>
              <div className="text-sm text-gray-600">
                체계적인 할 일 관리
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <User className="h-4 w-4" />
                <span>
                  {user.user_metadata?.name || user.email}
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSignOut}
                className="flex items-center gap-2"
              >
                <LogOut className="h-4 w-4" />
                로그아웃
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <TodoTree
              accessToken={accessToken}
              onProgressUpdate={handleProgressUpdate}
            />
          </div>
          <div className="lg:col-span-1">
            <DailyProgress accessToken={accessToken} />
          </div>
        </div>
      </main>
    </div>
  );
}