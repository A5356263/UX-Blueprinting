import '@liveblocks/react-ui/styles.css'
import './styles.css'

export const metadata = {
  title: '设计规格评审',
  robots: { index: false, follow: false, nocache: true },
}

export default function Layout({ children }) {
  return <html lang="zh-CN"><body>{children}</body></html>
}
