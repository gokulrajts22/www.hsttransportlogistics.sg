import { Component, OnDestroy, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { SupabaseService } from './supabase.service';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TIMEZONES, Region, TimezoneOption } from './timezones';

@Component({
  selector: 'hst-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, FormsModule, DatePipe],
  template: `
  @if (isHome) {
    <div class="announcement"><span class="pulse"></span> GLOBAL SHIPPING SOLUTIONS <span class="announce-sep">•</span> Moving your business forward, worldwide <span class="local-clock">{{ localPlace }} · {{ localDateTime }}</span></div>
    <header class="site-header">
      <a class="brand" routerLink="/" aria-label="HST home"><img src="assets/hst-logo-new.webp" alt="HST logo"><span><b>HST</b><small>TRANSPORT & LOGISTICS</small></span></a>
      <button class="mobile-toggle" (click)="menuOpen = !menuOpen" aria-label="Toggle navigation">☰</button>
      <nav [class.open]="menuOpen">
        <a href="#home">Home</a><a href="#services">Services</a><a href="#pricing">Pricing</a><a href="#about">About us</a><a href="#contact">Contact</a>
        <a href="#tracking">Track shipment</a><a routerLink="/login">Login / Portals</a><a class="btn btn-small btn-orange" href="#quote">Get a quote ↗</a>
      </nav>
      <button class="theme-button" (click)="themeOpen = !themeOpen" aria-label="Theme settings">☼</button>
    </header>
    @if (themeOpen) {
      <section class="theme-panel">
        <div class="theme-panel-head"><b>Display settings</b><button (click)="themeOpen=false">×</button></div>
        <div class="theme-options">
          <button [class.selected]="mode==='auto'" (click)="setMode('auto')">◷ <b>Auto</b><small>6 AM – 6 PM light</small></button>
          <button [class.selected]="mode==='light'" (click)="setMode('light')">☼ <b>Light</b></button>
          <button [class.selected]="mode==='dark'" (click)="setMode('dark')">☾ <b>Dark</b></button>
        </div>
        @if (mode==='auto') {
          <label class="field-label">Timezone</label>
          <input [(ngModel)]="search" placeholder="Search country or timezone">
          <div class="region-filters">
            @for (r of regions; track r) { <button [class.selected]="region===r" (click)="region=r">{{r}}</button> }
          </div>
          <div class="timezone-list">
            <button (click)="selectTimezone('local')">🌐 Local device time</button>
            @for (z of filteredZones; track z.timezone) { <button (click)="selectTimezone(z.timezone)">{{z.flag}} {{z.country}} <small>{{z.timezone}}</small></button> }
          </div>
        }
      </section>
    }
    <main>
      <section class="hero" id="home">
        <div class="hero-video-wrap" aria-hidden="true"><video #heroVideo autoplay muted loop playsinline webkit-playsinline preload="metadata" (loadedmetadata)="setHeroPlaybackRate($event)" poster="assets/hst-logistics-banner.webp" [hidden]="reducedMotion"><source src="https://videos.pexels.com/video-files/3195394/3195394-hd_1920_1080_25fps.mp4" type="video/mp4"></video><img class="transport-motion" src="assets/hst-transport-motion.svg" alt=""></div>
        <div class="hero-shade"></div><div class="hero-grid"></div>
        <div class="hero-content"><div class="eyebrow light"><span></span> FAST • SAFE • RELIABLE</div><h1>Connecting the world.<br><em>Delivering</em> possibilities.</h1><p>From first mile to final destination, HST makes global freight, import and export simpler, smarter and more dependable.</p><div class="hero-actions"><a class="btn btn-orange" href="#quote">Ship with HST ↗</a><a class="btn btn-glass" href="#services">Explore services ↓</a></div><div class="hero-trust"><div class="avatar-stack"><i>H</i><i>S</i><i>T</i></div><span><b>One partner.</b> Every mile. Every mode.</span></div></div>
        <div class="hero-bottom"><span>01 / GLOBAL LOGISTICS</span><span>BUILT TO MOVE BUSINESS</span><span>SCROLL TO EXPLORE ↓</span></div>
      </section>
      <section class="quick-strip"><div><span class="quick-icon">✈</span><span><b>Air freight</b><small>Speed across borders</small></span></div><div><span class="quick-icon teal">▤</span><span><b>Sea freight</b><small>Capacity for every cargo</small></span></div><div><span class="quick-icon orange">▰</span><span><b>Land transport</b><small>Connected door to door</small></span></div><div><span class="quick-icon">➜</span><span><b>Express delivery</b><small>When every minute counts</small></span></div><div><span class="quick-icon dark">⌂</span><span><b>Warehousing</b><small>Storage made seamless</small></span></div></section>
      <section class="section services-section" id="services"><div class="section-heading"><div><div class="eyebrow"><span></span> WHAT WE DO</div><h2>Logistics without<br><em>the limits.</em></h2></div><p>End-to-end freight and supply chain services designed around your cargo, your timelines and your customers.</p></div>
        <div class="service-grid">@for (s of services; track s.name) {<article class="service-card"><div class="service-top"><span class="service-number">{{s.no}}</span><span class="service-symbol">{{s.icon}}</span></div><h3>{{s.name}}</h3><p>{{s.description}}</p><a href="#quote">Explore {{s.name.toLowerCase()}} <b>↗</b></a></article>}</div>
      </section>
      <section class="split-section" id="about"><div class="split-visual"><img src="assets/hst-logistics-banner.webp" alt="HST transport network"></div><div class="split-copy"><div class="eyebrow"><span></span> THE HST DIFFERENCE</div><h2>Your cargo matters.<br><em>So does every detail.</em></h2><p>We bring freight services and customer support together to make shipping easier to plan, manage and trust. From international import and export to local delivery, our focus is clear communication and careful coordination.</p><div class="benefit-list"><div><i>✓</i><span><b>Global network</b><small>Reach across key international trade routes.</small></span></div><div><i>✓</i><span><b>Customer-first support</b><small>Clear updates and help when you need them.</small></span></div><div><i>✓</i><span><b>Secure cargo handling</b><small>Careful processes at every stage.</small></span></div></div></div></section>
      <section class="stats-section"><div class="stats-intro"><div class="eyebrow light"><span></span> OUR REACH</div><h2>Local care.<br><em>Global capability.</em></h2><p>One coordinated logistics partner for your worldwide shipping needs.</p></div><div class="stat"><b>150<span>+</span></b><small>Countries to serve</small></div><div class="stat"><b>7<span>+</span></b><small>Years experience</small></div><div class="stat"><b>10K<span>+</span></b><small>Happy clients</small></div><div class="stat"><b>99.9<span>%</span></b><small>On-time delivery</small></div></section>
      <section class="section pricing-section" id="pricing"><div class="section-heading"><div><div class="eyebrow"><span></span> SERVICE PRICING</div><h2>Clear rates.<br><em>Confident shipping.</em></h2></div><p>Transparent estimated pricing tailored to your needs. Final rates depend on cargo details, volume, route and destination.</p></div>
        <div class="pricing-toolbar"><div><b>Prices shown for your region</b><small>{{ localPlace }} · {{ currencyName(selectedCurrency) }}</small></div><label class="currency-picker">Display currency<select [(ngModel)]="selectedCurrency" name="currency" (ngModelChange)="onCurrencyChange()">@for(c of currencies;track c.code){<option [value]="c.code">{{c.code}} — {{c.name}}</option>}</select></label></div>
        @if(rateStatus){<p class="rate-status" aria-live="polite">{{rateStatus}}</p>}
        <div class="pricing-grid">@for(p of pricing;track p.name){<article class="price-card"><div class="price-icon">{{p.icon}}</div><h3>{{p.name}}</h3><p class="price-description">{{p.description}}</p><div class="price-amount">{{formatPrice(p.sgd)}}</div><small class="price-unit">per shipment (estimated)</small><div class="price-origin">🇸🇬 Base estimate: SGD {{p.sgd.toLocaleString('en-SG')}}</div><ul>@for(feature of p.features;track feature){<li><span>✓</span>{{feature}}</li>}</ul><button class="btn btn-orange full" (click)="requestServiceQuote(p.name)">Get Quote ↗</button></article>}</div>
        <p class="pricing-note">* Prices are estimates and may vary based on shipment specifics, volume and destination. Currency conversions are indicative and use the latest rate available from the exchange-rate service.</p>
      </section>
      <section class="quote-section" id="quote"><div class="quote-copy"><div class="eyebrow light"><span></span> LET'S GET MOVING</div><h2>Every great delivery<br>starts with a <em>conversation.</em></h2><p>Tell us what you need to move. Our team will help you find the right logistics solution.</p><div class="quote-points"><span>✓ Global freight options</span><span>✓ Personalised service</span><span>✓ Clear communication</span></div></div>
        <form class="quote-form" (ngSubmit)="sendQuote()"><h3>Request a quote</h3><p>Share a few details and we'll be in touch.</p><div class="form-row"><label>Your name<input required name="name" [(ngModel)]="quote.name" placeholder="Full name"></label><label>Work email<input required type="email" name="email" [(ngModel)]="quote.email" placeholder="name@company.com"></label></div><div class="form-row"><label>Service required<select name="service" [(ngModel)]="quote.service"><option>Air Freight</option><option>Ocean Freight</option><option>Road Transport</option><option>Rail Freight</option><option>Express Delivery</option><option>Warehousing</option><option>Supply Chain</option></select></label><label>Shipment type<select name="shipment" [(ngModel)]="quote.shipment"><option>Import</option><option>Export</option><option>Domestic</option></select></label></div><div class="form-row"><label>Origin<input name="origin" [(ngModel)]="quote.origin" placeholder="City / Country"></label><label>Destination<input name="destination" [(ngModel)]="quote.destination" placeholder="City / Country"></label></div><label>How can we help?<textarea name="message" [(ngModel)]="quote.message" rows="3" placeholder="Cargo details, timeline..."></textarea></label><button class="btn btn-orange full">Send quote request ↗</button><small class="form-note">Your request is transmitted securely to HST.</small>@if(quoteStatus){<div class="form-status">{{quoteStatus}}</div>}</form>
      </section>
      <section class="tracking-section" id="tracking"><div class="tracking-icon">⌖</div><div><div class="eyebrow"><span></span> SHIPMENT VISIBILITY</div><h2>Know where your cargo is.</h2><p>Enter your consignment or tracking reference to get started.</p></div><form class="tracking-form" (ngSubmit)="track()"><input required name="tracking" [(ngModel)]="trackingNumber" placeholder="Enter tracking number" aria-label="Tracking number"><button class="btn btn-navy">Track shipment →</button></form>@if(trackStatus){<div class="tracking-status">{{trackStatus}}</div>}@if(trackResult){<div class="tracking-result"><div class="tracking-result-head"><b>{{trackResult.ref}}</b><span class="status-pill">{{trackResult.status}}</span></div><p>{{trackResult.cargoType}} · {{trackResult.service}} · {{trackResult.origin}} → {{trackResult.destination}}</p><p><b>Estimated arrival:</b> {{trackResult.eta || 'To be confirmed'}}</p><div class="tracking-steps">@for(step of trackingSteps(trackResult.status);track step.label){<span [class.done]="step.done"><i>{{step.done?'✓':'•'}}</i>{{step.label}}</span>}</div><p>{{trackResult.notes || 'Shipment status last updated by HST operations.'}}</p><small>Last updated: {{trackResult.updated_at | date:'medium'}}</small></div>}</section>
      <section class="contact-section" id="contact"><div><div class="eyebrow"><span></span> TALK TO OUR TEAM</div><h2>Let's move<br><em>your world.</em></h2><p>Have a question about freight, imports, exports or customer support? Get in touch with HST.</p></div><div class="contact-card"><div><small>CALL US</small><b>+65 8379 0300</b></div><div><small>EMAIL</small><b>info@hsttransport.com</b></div><div><small>VISIT US</small><b>Level 8, The Metropolis Tower 2,<br>11 North Buona Vista Drive, Singapore</b></div><a class="btn btn-orange" href="mailto:info@hsttransport.com">Contact HST ↗</a></div></section>
    </main>
    <footer class="footer"><div class="footer-main"><div class="footer-brand"><a class="brand inverse" routerLink="/"><img src="assets/hst-logo-new.webp" alt=""><span><b>HST</b><small>TRANSPORT & LOGISTICS</small></span></a><p>Your trusted partner in logistics and transportation solutions worldwide.</p></div><div><h4>Explore</h4><a href="#about">About HST</a><a href="#services">Our services</a><a href="#pricing">Service pricing</a><a href="#quote">Get a quote</a></div><div><h4>Customer care</h4><a href="#tracking">Track shipment</a><a href="#contact">Contact support</a></div><div><h4>Portals</h4><a routerLink="/login">Admin access</a><a routerLink="/login">Customer portal</a><a routerLink="/login">Company portal</a></div></div><div class="footer-bottom"><span>© {{year}} HST Transport & Logistics. All rights reserved.</span><span>FAST • SAFE • RELIABLE</span><a href="#home">Back to top ↑</a></div></footer>
  } @else { <router-outlet /> }
  `,
  styles: [`
    .theme-panel{position:fixed;z-index:80;right:24px;top:88px;width:min(390px,calc(100vw - 32px));max-height:80vh;overflow:auto;background:#fff;color:#17243a;padding:20px;border-radius:16px;box-shadow:0 18px 60px #07162c33}
    .theme-panel-head{display:flex;justify-content:space-between;margin-bottom:14px}.theme-panel-head button{border:0;background:none;font-size:24px}
    .theme-options{display:flex;gap:8px;margin:12px 0}.theme-options button{flex:1;border:1px solid #dce3ec;background:#f8fafc;border-radius:10px;padding:10px;display:grid;gap:4px;text-align:left}.theme-options button.selected,.region-filters button.selected{border-color:#f28b32;background:#fff1e5;color:#a94d09}
    .theme-panel input{width:100%;padding:11px;border:1px solid #dce3ec;border-radius:8px}.field-label{display:block;font-size:12px;font-weight:700;margin:10px 0 6px}
    .region-filters{display:flex;flex-wrap:wrap;gap:5px;margin:10px 0}.region-filters button{border:1px solid #dce3ec;border-radius:20px;background:#fff;padding:6px 9px;font-size:11px}
    .timezone-list{display:grid;gap:4px;max-height:220px;overflow:auto}.timezone-list button{display:flex;justify-content:space-between;border:0;background:#f7f9fc;padding:9px;border-radius:7px;text-align:left}.timezone-list small{color:#64748b}
    .hero-video-wrap{background-size:cover;background-position:center}.hero-video-wrap video{width:100%;height:100%;object-fit:cover;transform:scale(1.035);filter:saturate(.88) contrast(1.08)}.hero-video-wrap video[hidden]{display:none}.transport-motion{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;opacity:.92;mix-blend-mode:screen}
    .tracking-status,.form-status{grid-column:1/-1;color:#a94d09;font-size:13px;margin-top:10px}.tracking-result{grid-column:1/-1;background:#fff;padding:18px;border:1px solid #e5eaf1;border-radius:12px;color:#26364b}.tracking-result-head{display:flex;justify-content:space-between;gap:12px}.tracking-result p{font-size:13px;margin:10px 0}.tracking-result small{color:#8995a5}.tracking-steps{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0}.tracking-steps span{display:flex;align-items:center;gap:6px;padding:7px 10px;border-radius:20px;background:#f1f4f8;color:#8290a2;font-size:11px}.tracking-steps span.done{background:#eaf6ef;color:#24734a}.tracking-steps i{font-style:normal;font-weight:800}.status-pill{background:#eaf6ef;color:#24734a;border-radius:20px;padding:5px 10px;font-size:11px}
    @media(max-width:850px){.site-header nav{display:none}.site-header nav.open{display:flex;position:absolute;top:75px;left:12px;right:12px;background:#fff;z-index:50;padding:20px;box-shadow:0 15px 35px #07162c22;flex-direction:column;align-items:stretch}.site-header nav.open a{padding:8px}}
  `]
})
export class AppComponent implements OnInit, OnDestroy {
  isHome = false;
  year = new Date().getFullYear();
  menuOpen = false; themeOpen = false; search = ''; region: Region | 'All' = 'All';
  regions: (Region | 'All')[] = ['All','Asia','Europe','Americas','Oceania','Africa'];
  mode: 'auto'|'light'|'dark' = 'auto'; zone = 'local'; dark = false;
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  quote = {name:'',email:'',service:'Air Freight',shipment:'Import',origin:'',destination:'',message:''};
  quoteStatus = ''; trackingNumber=''; trackStatus=''; trackResult: any = null;
  services = [
    {no:'01',icon:'✈',name:'Air Freight',description:'Time-critical international air cargo solutions with dependable handling from origin to destination.'},
    {no:'02',icon:'▤',name:'Ocean Freight',description:'Flexible FCL and LCL shipping for cost-effective movement of cargo across global trade lanes.'},
    {no:'03',icon:'▰',name:'Road Transport',description:'Reliable regional and cross-border trucking with coordinated pickup and final-mile delivery.'},
    {no:'04',icon:'🚆',name:'Rail Freight',description:'Practical, efficient rail solutions for long-distance cargo and multimodal supply chains.'},
    {no:'05',icon:'⇢',name:'Express Delivery',description:'Responsive delivery options that keep urgent consignments moving and customers informed.'},
    {no:'06',icon:'⌂',name:'Warehousing',description:'Secure storage, cargo handling and distribution support to keep inventory flowing.'}
  ];
  private timer?: ReturnType<typeof setInterval>;
  constructor(private db: SupabaseService, private router: Router) {
    // Keep the public homepage and portal shell in sync with Angular navigation.
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        this.isHome = event.urlAfterRedirects === '/';
      }
    });
  }
  localDateTime = '';
  localPlace = 'Local time';
  selectedCurrency = 'SGD';
  rateStatus = 'Loading current exchange rates…';
  private exchangeRates: Record<string, number> = { SGD: 1 };
  currencies = [
    {code:'SGD',name:'Singapore Dollar'},{code:'INR',name:'Indian Rupee'},{code:'USD',name:'US Dollar'},
    {code:'EUR',name:'Euro'},{code:'GBP',name:'British Pound'},{code:'MYR',name:'Malaysian Ringgit'},
    {code:'AED',name:'UAE Dirham'},{code:'AUD',name:'Australian Dollar'},{code:'CAD',name:'Canadian Dollar'},
    {code:'CNY',name:'Chinese Yuan'},{code:'JPY',name:'Japanese Yen'},{code:'THB',name:'Thai Baht'}
  ];
  pricing = [
    {name:'Ocean Freight',icon:'🚢',description:'Full container load shipping',sgd:2500,features:['FCL & LCL options available','Door-to-door delivery','Container tracking included','Customs clearance support']},
    {name:'Air Freight',icon:'✈️',description:'Express air cargo delivery',sgd:5000,features:['Priority handling','Temperature-controlled options','Real-time flight tracking','Express customs clearance']},
    {name:'Road Transport',icon:'🚚',description:'Reliable trucking services',sgd:800,features:['FTL and LTL available','Flexible scheduling','GPS tracking included','Refrigerated options']},
    {name:'Rail Freight',icon:'🚆',description:'Cost-effective rail transport',sgd:1500,features:['Intermodal solutions','Bulk shipping available','Eco-friendly option','Cross-border service']},
    {name:'Warehousing',icon:'🏬',description:'Secure storage facilities',sgd:1200,features:['Climate-controlled','24/7 security','Inventory management','Pick & pack services']},
    {name:'Supply Chain',icon:'🌐',description:'End-to-end solutions',sgd:3000,features:['Consulting services','Vendor management','Order fulfillment','Returns handling']}
  ];
  get filteredZones(): TimezoneOption[] { const q=this.search.toLowerCase(); return TIMEZONES.filter(z=>(this.region==='All'||z.region===this.region)&&(`${z.country} ${z.timezone}`.toLowerCase().includes(q))); }
  ngOnInit(): void {
    try { const m=localStorage.getItem('themeMode'); if(m==='light'||m==='dark'||m==='auto')this.mode=m; this.zone=localStorage.getItem('autoTimezone')||'local'; } catch {}
    this.detectVisitorRegion(); this.updateLocalClock(); this.applyTheme(); this.timer=setInterval(()=>{this.updateLocalClock();if(this.mode==='auto')this.applyTheme();},2000);
  }
  ngOnDestroy(): void { if(this.timer)clearInterval(this.timer); }
  setMode(mode:'auto'|'light'|'dark'): void { this.mode=mode; try{localStorage.setItem('themeMode',mode);}catch{} this.applyTheme(); }
  selectTimezone(zone:string): void { this.zone=zone;this.region='All';this.search='';try{localStorage.setItem('autoTimezone',zone);}catch{}this.detectVisitorRegion();this.updateLocalClock();this.applyTheme(); }
  private applyTheme(): void {
    let isDark=this.mode==='dark';
    if(this.mode==='auto'){
      try{const tz=this.zone==='local'?Intl.DateTimeFormat().resolvedOptions().timeZone:this.zone;const h=Number(new Intl.DateTimeFormat('en-US',{hour:'2-digit',hourCycle:'h23',timeZone:tz}).format(new Date()));isDark=h<6||h>=18;}
      catch{const h=new Date().getHours();isDark=h<6||h>=18;this.zone='local';}
    }
    this.dark=isDark;document.body.classList.toggle('dark',isDark);
  }
  private get visitorTimezone(): string { return this.zone==='local' ? (Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC') : this.zone; }
  private detectVisitorRegion(): void {
    const tz=this.visitorTimezone;
    this.localPlace=tz.split('/').pop()?.replace(/_/g,' ') || 'Local time';
    const currencyByZone: Record<string,string> = {
      'Asia/Kolkata':'INR','Asia/Calcutta':'INR','Asia/Singapore':'SGD','Asia/Kuala_Lumpur':'MYR',
      'Asia/Dubai':'AED','Asia/Tokyo':'JPY','Asia/Shanghai':'CNY','Asia/Bangkok':'THB',
      'Europe/London':'GBP','Europe/Paris':'EUR','Europe/Berlin':'EUR','Australia/Sydney':'AUD',
      'America/New_York':'USD','America/Chicago':'USD','America/Los_Angeles':'USD','America/Toronto':'CAD'
    };
    const detected=currencyByZone[tz] || 'SGD';
    try { const saved=localStorage.getItem('preferredCurrency'); this.selectedCurrency=saved && this.currencies.some(c=>c.code===saved) ? saved : detected; } catch { this.selectedCurrency=detected; }
    this.loadExchangeRates();
  }
  private updateLocalClock(): void {
    try { this.localDateTime=new Intl.DateTimeFormat(undefined,{timeZone:this.visitorTimezone, dateStyle:'medium',timeStyle:'medium'}).format(new Date()); }
    catch { this.localDateTime=new Date().toLocaleString(); }
  }
  currencyName(code:string): string { return this.currencies.find(c=>c.code===code)?.name || code; }
  formatPrice(sgd:number): string {
    const rate=this.exchangeRates[this.selectedCurrency] ?? 1;
    const amount=sgd*rate;
    try { return new Intl.NumberFormat(undefined,{style:'currency',currency:this.selectedCurrency,maximumFractionDigits:2}).format(amount); }
    catch { return `${this.selectedCurrency} ${amount.toFixed(2)}`; }
  }
  onCurrencyChange(): void { try{localStorage.setItem('preferredCurrency',this.selectedCurrency);}catch{} }
  private async loadExchangeRates(): Promise<void> {
    try {
      const response=await fetch('https://open.er-api.com/v6/latest/SGD');
      if(!response.ok) throw new Error('Exchange rate service unavailable');
      const data=await response.json();
      if(data?.result==='success' && data.rates){this.exchangeRates=data.rates;this.exchangeRates['SGD']=1;this.rateStatus=`Exchange rates updated ${new Date(data.time_last_update_utc || Date.now()).toLocaleDateString()}.`;}
      else throw new Error('No exchange rates returned');
    } catch { this.rateStatus='Live exchange rates are unavailable. Showing the SGD base estimate until a connection is available.'; }
  }
  requestServiceQuote(service:string): void { this.quote.service=service; const el=document.getElementById('quote'); el?.scrollIntoView({behavior:'smooth'}); this.quoteStatus=`${service} selected. Complete the form to request a tailored quote.`; }
  async sendQuote(): Promise<void> {
    try {
      await this.db.addQuote(this.quote);
      this.quoteStatus=`Thank you, ${this.quote.name}. Your quote request has been securely submitted to HST.`;
      this.quote={name:'',email:'',service:'Air Freight',shipment:'Import',origin:'',destination:'',message:''};
    } catch (e:any) {
      this.quoteStatus=e?.message || 'Quote submission is unavailable. Please try again later.';
    }
  }
  setHeroPlaybackRate(event: Event): void { const video=event.target as HTMLVideoElement; video.playbackRate=0.72; video.defaultPlaybackRate=0.72; }
  trackingSteps(status:string): {label:string;done:boolean}[] { const steps=['Booked','Picked up','In transit','Customs clearance','Out for delivery','Delivered']; const current=steps.indexOf(status); return steps.map((label,index)=>({label,done:current>=0?index<=current:label===status})); }
  async track(): Promise<void> {
    this.trackResult=null;this.trackStatus='';
    try {
      if (!this.db.client) throw new Error('Shipment tracking is temporarily unavailable.');
      const {data,error}=await this.db.client.rpc('public_track_shipment',{tracking_code:this.trackingNumber.trim().toUpperCase()});
      if(error) throw error;
      if(data && data.length){const row=data[0];this.trackResult={...row,cargoType:row.cargo_type,notes:row.public_notes,updatedAt:row.updated_at};this.trackStatus='Latest public tracking information found.';}
      else this.trackStatus='We could not find that reference. Please check the tracking number or contact customer support.';
    } catch(e:any) {
      this.trackStatus=e?.message || 'Tracking is temporarily unavailable. Please try again later.';
    }
  }
}