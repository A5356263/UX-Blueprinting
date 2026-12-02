import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

const documentComponents = {
  a: ({ children }) => <span>{children}</span>,
  img: ({ alt }) => <span>{alt ?? ''}</span>,
  table: ({ children }) => <div className="table-scroll" tabIndex={0}><table>{children}</table></div>,
}

export default function ReviewDocument({ content, stripHeading = false }) {
  const markdown = stripHeading ? content.trimStart().replace(/^#[ \t]+[^\r\n]+(?:\r?\n|$)/, '') : content
  return (
    <div className="document">
      <Markdown skipHtml remarkPlugins={[remarkGfm]} components={documentComponents}>{markdown}</Markdown>
    </div>
  )
}
