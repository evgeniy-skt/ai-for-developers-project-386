import { BookingPage } from '@/pages/BookingPage'
import { HomePage } from '@/pages/HomePage'
import { OwnerMeetingsPrototype } from '@/pages/owner-prototype/OwnerMeetingsPrototype'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/booking" element={<BookingPage />} />
        {import.meta.env.DEV && (
          <Route path="/prototype/owner-meetings" element={<OwnerMeetingsPrototype />} />
        )}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
