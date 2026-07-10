import { Link } from 'react-router-dom'
import { FiCpu, FiCheckCircle, FiBarChart2, FiShield, FiArrowRight } from 'react-icons/fi'
import '../styles/landing.css'

function Landing() {
  const features = [
    {
      icon: <FiCpu />,
      title: 'AI-Powered Feedback',
      description: 'Get instant, rubric-based feedback on your assignments powered by advanced AI analysis.'
    },
    {
      icon: <FiCheckCircle />,
      title: 'Instructor Approval',
      description: 'Every AI suggestion is reviewed and approved by instructors before reaching students.'
    },
    {
      icon: <FiBarChart2 />,
      title: 'Class Analytics',
      description: 'Comprehensive dashboards showing common mistakes, score distributions, and trends.'
    },
    {
      icon: <FiShield />,
      title: 'Secure & Private',
      description: 'Role-based access control ensures data privacy and secure submission handling.'
    }
  ]

  return (
    <div className="landing">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-bg-shapes">
          <div className="shape shape-1"></div>
          <div className="shape shape-2"></div>
          <div className="shape shape-3"></div>
        </div>
        <div className="hero-content">
          <div className="hero-badge">🎓 AI-Powered Education</div>
          <h1 className="hero-title">
            Smart Assignment
            <span className="gradient-text"> Feedback</span>
            <br />Platform
          </h1>
          <p className="hero-subtitle">
            Submit your coding assignments and written answers. Our AI analyzes your work
            against rubric criteria and provides detailed, constructive feedback —
            all reviewed by your instructor before you see it.
          </p>
          <div className="hero-actions">
            <Link to="/register" className="btn btn-primary btn-lg">
              Get Started <FiArrowRight />
            </Link>
            <Link to="/login" className="btn btn-outline btn-lg">
              Sign In
            </Link>
          </div>
          <div className="hero-stats">
            <div className="stat">
              <span className="stat-number">500+</span>
              <span className="stat-label">Submissions Graded</span>
            </div>
            <div className="stat">
              <span className="stat-number">95%</span>
              <span className="stat-label">Satisfaction Rate</span>
            </div>
            <div className="stat">
              <span className="stat-number">10x</span>
              <span className="stat-label">Faster Feedback</span>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features">
        <div className="section-header">
          <h2>Why Choose <span className="gradient-text">HimShikhar</span>?</h2>
          <p>A complete feedback ecosystem for modern education</p>
        </div>
        <div className="features-grid">
          {features.map((feature, index) => (
            <div className="feature-card" key={index} style={{ animationDelay: `${index * 0.1}s` }}>
              <div className="feature-icon">{feature.icon}</div>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="how-it-works">
        <div className="section-header">
          <h2>How It <span className="gradient-text">Works</span></h2>
          <p>Three simple steps to better feedback</p>
        </div>
        <div className="steps">
          <div className="step">
            <div className="step-number">01</div>
            <h3>Submit</h3>
            <p>Upload your assignment in PDF, DOCX, TXT, or ZIP format through the student portal.</p>
          </div>
          <div className="step-connector"></div>
          <div className="step">
            <div className="step-number">02</div>
            <h3>AI Analyzes</h3>
            <p>Our AI evaluates your work against the rubric criteria and generates detailed feedback.</p>
          </div>
          <div className="step-connector"></div>
          <div className="step">
            <div className="step-number">03</div>
            <h3>Review & Publish</h3>
            <p>Your instructor reviews the AI feedback, adds notes, and publishes it to you.</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="footer-content">
          <div className="footer-brand">
            <span className="brand-icon">🎓</span>
            <span>HimShikhar</span>
          </div>
          <p>AI Assignment Feedback Platform — Built for better education.</p>
          <p className="footer-copy">© 2026 HimShikhar. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}

export default Landing
