import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

function App() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/40 p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Календарь звонков</CardTitle>
          <CardDescription>
            Сервис для бронирования календаря
          </CardDescription>
        </CardHeader>
        <CardContent className="text-muted-foreground">
          Каркас приложения готов к разработке.
        </CardContent>
      </Card>
    </main>
  )
}

export default App
