import { useLocation, useNavigate } from 'react-router-dom'

export default function BackButton({ fallback }) {
  const navigate = useNavigate()
  const { key } = useLocation()
  // key is 'default' when the page was opened directly, so there is no in-app page to return to
  return <button type="button" className="btn" onClick={() => (key === 'default' ? navigate(fallback) : navigate(-1))}>رجوع</button>
}
