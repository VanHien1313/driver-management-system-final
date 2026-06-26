export default function LoadingState({ message }) {
  return (
    <div className="flex min-h-[16rem] items-center justify-center p-6">
      <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white px-5 py-4 text-sm text-gray-600 shadow-sm">
        <span className="h-5 w-5 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
        <span>{message}</span>
      </div>
    </div>
  )
}
