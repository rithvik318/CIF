import ScrollToTop from '@/components/common/ScrollToTop'
import AppRoutes from '@/routes/AppRoutes'
import SuggestionButton from '@/components/common/SuggestionButton'

export default function App() {
  return (
    <>
      <ScrollToTop />
      <AppRoutes />
      <SuggestionButton />
    </>
  )
}
