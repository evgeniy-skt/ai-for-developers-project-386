import { BookingPage } from '@/pages/BookingPage'
import { GuestBookingPage } from '@/pages/GuestBookingPage'
import { HomePage } from '@/pages/HomePage'
import { OwnerEventTypesPage } from '@/pages/OwnerEventTypesPage'
import { OwnerSchedulePage } from '@/pages/OwnerSchedulePage'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/booking" element={<BookingPage />} />
        <Route path="/booking/manage" element={<GuestBookingPage />} />
        <Route path="/owner" element={<Navigate to="/owner/event-types" replace />} />
        <Route path="/owner/event-types" element={<OwnerEventTypesPage />} />
        <Route path="/owner/schedule" element={<OwnerSchedulePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
