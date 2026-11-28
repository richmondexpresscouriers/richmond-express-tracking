import './globals.css'

export const metadata = {
  title: 'Richmond Express Couriers | Delivery Tracking',
  description: 'Track your Richmond Express Couriers delivery',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en-GB">
      <body>{children}</body>
    </html>
  )
}
