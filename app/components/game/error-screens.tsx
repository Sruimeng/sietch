interface ErrorScreenProps {
  onBack: () => void;
}

export function LoadingScreen(): React.JSX.Element {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-gray-900 text-white">
      <div className="flex flex-col items-center gap-4">
        <div className="h-12 w-12 animate-spin border-4 border-gray-700 border-t-blue-500 rounded-full" />
        <p className="text-lg">加载中...</p>
      </div>
    </div>
  );
}

export function NoSessionError({ onBack }: ErrorScreenProps): React.JSX.Element {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-gray-900 text-white">
      <div className="flex flex-col items-center gap-6 text-center">
        <div className="text-6xl">⚠️</div>
        <h2 className="text-2xl font-bold">未找到游戏存档</h2>
        <p className="text-gray-400">请先创建或选择一个游戏存档</p>
        <button
          onClick={onBack}
          className="rounded-lg bg-blue-600 px-8 py-3 font-semibold transition-colors hover:bg-blue-700"
        >
          返回首页
        </button>
      </div>
    </div>
  );
}

export function SessionNotFound({ onBack }: ErrorScreenProps): React.JSX.Element {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-gray-900 text-white">
      <div className="flex flex-col items-center gap-6 text-center">
        <div className="text-6xl">🔍</div>
        <h2 className="text-2xl font-bold">存档不存在</h2>
        <p className="text-gray-400">该存档可能已被删除或损坏</p>
        <button
          onClick={onBack}
          className="rounded-lg bg-blue-600 px-8 py-3 font-semibold transition-colors hover:bg-blue-700"
        >
          返回首页
        </button>
      </div>
    </div>
  );
}
