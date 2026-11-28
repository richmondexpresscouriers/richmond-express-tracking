const website = 'https://www.richmondexpresscouriers.co.uk';
const phoneLabel = '07368 922515';
const phoneHref = 'tel:+447368922515';
const email = 'info@richmondexpresscouriers.co.uk';
const whatsappHref = 'https://wa.me/447368922515';
const facebookHref = 'https://www.facebook.com/people/Richmond-Express-Couriers/61593052763175/';

const navigation = [
  ['Home', '/'],
  ['Courier Services', '/courier-services'],
  ['Get a quote', '/get-a-quote'],
];

const explore = [
  ...navigation.slice(0, 2),
  ['Areas We Cover', '/areas-we-cover'],
  ['Contact', '/get-a-quote'],
  ['Business Accounts', '/business-accounts'],
  ['Vehicle Options', '/van-availability'],
  ['Customer Reviews', '/customer-reviews'],
];

function BrandLink() {
  return (
    <a className="site-brand" href={`${website}/`}>
      <img src="/richmond-logo.jpg" width="52" height="52" alt="" />
      <span>Richmond Express <span>Couriers</span></span>
    </a>
  );
}

function WebsiteNav({ className }) {
  return (
    <nav className={className} aria-label="Website navigation">
      {navigation.map(([label, path]) => (
        <a key={path} href={`${website}${path}`} className={path === '/get-a-quote' ? 'site-quote' : undefined}>
          {label}
        </a>
      ))}
    </nav>
  );
}

export function SiteHeader({ staff = false }) {
  return (
    <header className="site-header">
      <a className="site-skip" href="#main-content">Skip to content</a>
      <div className="site-contact-bar">
        <div className="site-frame site-contact-inner">
          <a href={phoneHref}><span aria-hidden="true">☎</span> {phoneLabel}</a>
          <span className="site-availability">Available 24/7</span>
          <a className="site-contact-email" href={`mailto:${email}`}><span aria-hidden="true">✉</span> {email}</a>
          {!staff && (
            <div className="site-social">
              <a href={facebookHref} aria-label="Facebook">f</a>
              <a href={whatsappHref}>WhatsApp</a>
            </div>
          )}
        </div>
      </div>
      <div className="site-frame site-header-inner">
        <BrandLink />
        {!staff && (
          <>
            <WebsiteNav className="site-desktop-nav" />
            <details className="site-mobile-menu">
              <summary><span className="site-menu-icon" aria-hidden="true" /><span className="site-visually-hidden">Menu</span></summary>
              <WebsiteNav className="site-mobile-nav" />
            </details>
          </>
        )}
      </div>
    </header>
  );
}

export function SiteFooter({ staff = false }) {
  return (
    <footer className="site-footer">
      <div className="site-frame">
        {!staff && (
          <div className="site-footer-grid">
            <div>
              <BrandLink />
              <p>Delivering across the UK, 24/7.</p>
            </div>
            <nav aria-labelledby="site-footer-explore">
              <h2 id="site-footer-explore">Explore</h2>
              <ul>
                {explore.map(([label, path]) => <li key={path}><a href={`${website}${path}`}>{label}</a></li>)}
              </ul>
            </nav>
            <div>
              <h2>Contact and tracking</h2>
              <ul>
                <li><a href={phoneHref}>{phoneLabel}</a></li>
                <li><a href={`mailto:${email}`}>{email}</a></li>
                <li><a href={whatsappHref}>Message us on WhatsApp</a></li>
                <li><a href="/">Track My Delivery</a></li>
              </ul>
            </div>
          </div>
        )}
        <div className="site-footer-base">
          <p>© 2026 Richmond Express Couriers</p>
          <a href={`${website}/privacy-policy`}>Privacy Policy</a>
        </div>
      </div>
    </footer>
  );
}
