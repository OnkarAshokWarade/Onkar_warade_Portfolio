import DigitClassifier from '../components/DigitClassifier'
import { ArrowUpRight, Check, ChevronDown, Code2, Network } from 'lucide-react'
import { personalInfo, socialLinks } from '../data/portfolioData'

function HeroSection() {
  return (
    <section className="hero" id="home"><div className="hero-inner"><div className="hero-copy">
      <div className="eyebrow"><span className="pulse-dot" aria-hidden="true" />{personalInfo.primaryRole.toUpperCase()} <i aria-hidden="true" /> {personalInfo.secondaryRole.toUpperCase()}</div>
      <h1>Building <em>intelligent products</em> for the real world.</h1>
      <p className="hero-text">I’m {personalInfo.name}, an {personalInfo.primaryRole} and {personalInfo.secondaryRole} focused on turning complex ideas into scalable, elegant digital experiences.</p>
      <div className="hero-actions"><a className="button button-primary" href="#contact">Let’s Connect <ArrowUpRight size={18} aria-hidden="true" /></a><a className="button button-quiet" href="#skills">Explore Skills <ChevronDown size={18} aria-hidden="true" /></a></div>
      <div className="social-row"><span>FIND ME ONLINE</span><a href={socialLinks.linkedin.url} target="_blank" rel="noreferrer" aria-label={`${personalInfo.name.split(' ')[0]} on LinkedIn`}><Network size={18} /></a><a href={socialLinks.github.url} target="_blank" rel="noreferrer" aria-label={`${personalInfo.name.split(' ')[0]} on GitHub`}><Code2 size={18} /></a></div>
      <div className="availability hero-availability"><span><Check size={14} /></span><p>Currently building with AI, ML &amp; modern web technologies.</p></div>
    </div><div className="hero-art hero-profile-area">
      <figure className="hero-profile-frame">
        <div className="hero-profile-crop"><img src="/onkar-profile.jpeg" alt={`${personalInfo.name}, AI and ML engineer and full stack developer`} width="1254" height="1254" fetchPriority="high" decoding="async" /></div>
      </figure>
      <DigitClassifier />
    </div></div></section>
  )
}

export default HeroSection
