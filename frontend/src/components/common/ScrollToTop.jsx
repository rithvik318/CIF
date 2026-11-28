import { useScrollToTop } from '@/hooks/useScrollToTop'

// Mounted once inside the router so every navigation starts at the top.
export default function ScrollToTop() {
  useScrollToTop()
  return null
}
