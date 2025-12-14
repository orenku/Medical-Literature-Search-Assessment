import './globals.css'

export const metadata = {
  title: 'Medical Search App',
  description: 'Search medical articles from PubMed',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

