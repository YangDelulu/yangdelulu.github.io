import PageNavigation from '../components/PageNavigation'
import './About.css'

export default function About() {
  return (
    <main className="about-page">
      <PageNavigation section="About" />

      <header className="about-intro">
        <h1>Yang Lu</h1>
        <p className="about-byline">Software engineer <span aria-hidden="true">·</span> INTP-A</p>
      </header>

      <div className="about-copy">
        <p>Hi, I’m Yang. I like making things for my own use. This little corner of the internet is home to my side projects, handy tools, and stories from games I’ve enjoyed.</p>
        <p>In my free time I’m usually watching shows, gaming, or doing other sussy things.</p>
        <p>I’ll eat literally anything. Food recommendations welcome.</p>
      </div>

      <p className="about-background">Previously at Microsoft. Studied software engineering at Waterloo.</p>

      <footer className="about-contact">
        <a href="mailto:YangLu.dev@gmail.com">Say hello <span aria-hidden="true">↗</span></a>
        <span>YangLu.dev@gmail.com</span>
      </footer>
    </main>
  )
}
