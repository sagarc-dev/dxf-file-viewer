import './globals.css'
import { Providers } from './providers'

export const metadata = {
  title: 'DXF Viewer',
  description: 'View AutoCAD DXF files and extract Bill of Materials — free, no API needed',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
