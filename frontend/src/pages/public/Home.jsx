import HeadMessage from '@/components/home/HeadMessage'
import Hero from '@/components/home/Hero'
import VisionMission from '@/components/home/VisionMission'
import WelcomeCIF from '@/components/home/WelcomeCIF'
import EventsHome from '@/components/home/EventsHome'
import AnnouncementsHome from '@/components/home/AnnouncementsHome'
import PopularInstruments from '@/components/home/PopularInstruments'
import GalleryPreview from '@/components/home/GalleryPreview'

// Section order follows the official CIF site structure:
// Hero → Head's Message → Vision & Mission → Welcome → Events → Announcements
// → remaining existing sections → Gallery Preview.
export default function Home() {
  return (
    <>
      <Hero />
      <HeadMessage />
      <VisionMission />
      <WelcomeCIF />
     <div className="container-page py-14 lg:py-16">
  <div className="grid gap-8 lg:grid-cols-2 items-start">
    <EventsHome />
    <AnnouncementsHome />
  </div>
</div>
      <PopularInstruments />
<GalleryPreview />
    </>
  )
}
