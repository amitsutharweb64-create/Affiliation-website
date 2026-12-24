import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/** HTML inside the text is ignored, so an article cannot inject a script. */
export const Markdown = ({ children }) => (
  <div className="prose"><ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown></div>
);
