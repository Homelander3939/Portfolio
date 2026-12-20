// One source of copy for the site, CVs, structured data and plain-text profiles.
export const base = 'https://homelander3939.github.io/Portfolio/'
export const email = 'ananiadevsurashvili@gmail.com'
export const linkedIn = 'https://www.linkedin.com/in/anania-devsurashvili/'
export const github = 'https://github.com/Homelander3939'
export const udemy = 'https://www.udemy.com/user/anania-devsurashvili/'
export const studio = 'https://devsolabs.com/'
export const credentials = [
  ['CSM', 'Certified ScrumMaster', 'Scrum Alliance'],
  ['PSM II', 'Professional Scrum Master II', 'Scrum.org'],
  ['PSM I', 'Professional Scrum Master I', 'Scrum.org'],
  ['PSPO I', 'Professional Scrum Product Owner I', 'Scrum.org'],
  ['PSK I', 'Professional Scrum with Kanban I', 'Scrum.org'],
  ['PAL I', 'Professional Agile Leadership I', 'Scrum.org']
]

export function profile(lang) {
  const t = (en, ka) => lang === 'ka' ? ka : en
  const first = t('Anania', 'ანანია')
  const last = t('Devsurashvili', 'დევსურაშვილი')
  const name = first + ' ' + last
  const role = t('Senior Scrum Master', 'უფროსი Scrum Master')
  const coach = t('Agile Coach', 'Agile ქოუჩი')
  const title = t(name + ' | Senior Scrum Master & Agile Coach', name + ' | Scrum Master და Agile ქოუჩი')
  const intro = t(
    'I’ve worked in IT for 8 years, including 6 years leading and coaching software teams.',
    'IT სფეროში 8-წლიანი გამოცდილება მაქვს, აქედან 6 წელი გუნდების მართვასა და ქოუჩინგში.'
  )
  const description = t(
    'Anania Devsurashvili, Senior Scrum Master and Agile Coach in Tbilisi. 8 years in IT, including 6 leading and coaching teams. Open to roles and contracts.',
    'ანანია დევსურაშვილი, Scrum Master და Agile ქოუჩი თბილისში. 8 წელი IT სფეროში, აქედან 6 წელი გუნდების მართვასა და ქოუჩინგში. გამოცდილება, პროექტები და CV.'
  )
  const available = t('Open to full-time & contract work', 'ღია ვარ დასაქმებისა და თანამშრომლობისთვის')
  const city = t('Tbilisi, Georgia', 'თბილისი, საქართველო')
  const languages = t('Georgian (native), English (professional), Russian (basic)', 'ქართული (მშობლიური), ინგლისური (სამუშაო დონე), რუსული (საბაზისო)')
  const summary = intro + ' ' + t(
    'I recruited and coached a team of interns who shipped two internal platforms. My work spans Scrum, Kanban, product development and AI automation.',
    'სტაჟიორებისგან შევქმენი გუნდი, რომელმაც ორი შიდა პლატფორმა დანერგა. ვმუშაობ Scrum-ისა და Kanban-ის დანერგვაზე, პროდუქტების განვითარებასა და AI ავტომატიზაციაზე.'
  )
  const jobs = [
    {
      company: 'Caucasus Auto Import', role: role + t(' & ', ' და ') + coach,
      date: t('Jan 2024 – Present', 'იან 2024 – დღემდე'),
      text: t('I work with product and operations teams to introduce Scrum and Kanban. I configure Jira boards and use cycle time and work in progress to spot bottlenecks in retrospectives.',
        'პროდუქტისა და ოპერაციების გუნდებთან ერთად ვნერგავ Scrum-სა და Kanban-ს. ვაწყობ Jira-ს დაფებს. რეტროსპექტივებზე ვაანალიზებთ ამოცანების შესრულების დროსა და მიმდინარე სამუშაოს მოცულობას, რათა ვიპოვოთ შეფერხების მიზეზები.')
    },
    {
      company: 'Devso Labs', role: t('Founder & AI Product Manager', 'დამფუძნებელი და AI პროდუქტების მენეჯერი'),
      date: t('Jan 2024 – Present', 'იან 2024 – დღემდე'), url: studio,
      text: t('I decide what to build, write requirements and test releases for small business software and automated newsrooms. I also founded AI Software Factory Ltd in London in 2025.',
        'ვგეგმავ მცირე ბიზნესისთვის განკუთვნილი პროგრამებისა და ავტომატიზებული საინფორმაციო საიტების განვითარებას. ვწერ მოთხოვნებს და ვამოწმებ ახალ ვერსიებს. 2025 წელს ლონდონში დავაფუძნე AI Software Factory Ltd.')
    },
    {
      company: 'Betsson Group', role: t('Scrum Master & Agile Coach', 'Scrum Master და Agile ქოუჩი'),
      date: t('Mar 2021 – Jan 2024', 'მარ 2021 – იან 2024'),
      text: t('I coached a new team from their first sprint through two production releases. I also coordinated the Georgia and Ireland teams on Europebet’s AWS infrastructure project in 2023.',
        'ახალ გუნდს პირველი სპრინტიდან ორი პლატფორმის დანერგვამდე ვეხმარებოდი. 2023 წელს Europebet-ის AWS ინფრასტრუქტურის პროექტზე საქართველოსა და ირლანდიის გუნდების მუშაობას ვუწევდი კოორდინაციას.')
    },
    {
      company: t('Alte University', 'ალტე უნივერსიტეტი'), role: t('IT Lecturer', 'IT მიმართულების ლექტორი'),
      date: t('From Sep 2022', 'სექ 2022-დან'),
      text: t('I designed a five-credit blockchain course with 44 contact hours and taught smart contracts, technology history and Agile project management in English.',
        'შევადგინე ბლოკჩეინის ტექნოლოგიების ხუთკრედიტიანი კურსი 44 საკონტაქტო საათით. ინგლისურად ვასწავლიდი ჭკვიან კონტრაქტებს, ტექნოლოგიების ისტორიასა და პროექტების მართვას Agile მიდგომით.')
    },
    {
      company: 'IT STEP Academy Georgia', role: t('IT Project Manager', 'IT პროექტების მენეჯერი'),
      date: t('Jun 2019 – Mar 2021', 'ივნ 2019 – მარ 2021'),
      text: t('I ran IT education programs, international hackathons and innovation summits, coordinating instructors, operations staff and partners.',
        'ვმართავდი IT საგანმანათლებლო პროგრამებს, საერთაშორისო ჰაკათონებსა და ინოვაციების სამიტებს. ვათანხმებდი ლექტორების, საორგანიზაციო გუნდისა და პარტნიორების მუშაობას.')
    },
    {
      company: 'Soy Erasmus Valencia', role: t('IT Project Manager & SEO Lead', 'IT პროექტებისა და SEO-ს ხელმძღვანელი'),
      date: t('Jan 2020 – Jun 2022', 'იან 2020 – ივნ 2022'),
      text: t('On a remote contract, I coordinated website releases and technical SEO work with developers and designers in Trello.',
        'დისტანციურ პროექტზე დეველოპერებსა და დიზაინერებთან ერთად Trello-ში ვგეგმავდი ვებსაიტის განახლებებსა და ტექნიკური SEO-ს გაუმჯობესებას.')
    },
    {
      company: t('Parliament of Georgia', 'საქართველოს პარლამენტი'), role: t('Researcher', 'მკვლევარი'),
      date: '2018 – 2024',
      text: t('I worked on policy research, international youth projects and digital communications for the Sports and Youth Affairs Committee.',
        'სპორტისა და ახალგაზრდულ საქმეთა კომიტეტში ვმუშაობდი კვლევებზე, საერთაშორისო ახალგაზრდულ პროექტებსა და ციფრულ კომუნიკაციაზე.')
    }
  ]
  const education = [
    [t('M.A. in Public Management', 'საჯარო მმართველობის მაგისტრი'), t('German University of Administrative Sciences Speyer', 'შპაიერის ადმინისტრაციულ მეცნიერებათა გერმანული უნივერსიტეტი'), '2018 – 2021'],
    [t('B.A. in Social and Political Science', 'სოციალურ და პოლიტიკურ მეცნიერებათა ბაკალავრი'), t('Ivane Javakhishvili Tbilisi State University', 'ივანე ჯავახიშვილის სახელობის თბილისის სახელმწიფო უნივერსიტეტი'), '2014 – 2018']
  ]
  const teaching = t('I wrote 320 practice questions for the PSM I exam and 240 for PAL I. Both courses are on Udemy.',
    'PSM I გამოცდისთვის 320 სავარჯიშო კითხვა შევადგინე, PAL I-ისთვის კი 240. ორივე კურსი ხელმისაწვდომია Udemy-ზე.')
  const categories = {
    all: t('All work', 'ყველა'),
    product: t('Products', 'პროდუქტები'),
    ai: t('AI & Automation', 'AI და ავტომატიზაცია'),
    teams: t('Team delivery', 'გუნდური მუშაობა')
  }
  const founder = t('Founder & lead developer', 'დამფუძნებელი და წამყვანი დეველოპერი')
  const publisher = t('Founder & AI product manager', 'დამფუძნებელი და AI პროდუქტის მენეჯერი')
  const projects = [
    {
      slug: 'smartbookly', name: 'SmartBookly', category: 'product', url: 'https://smartbookly.com/',
      role: founder, field: t('Business software', 'ბიზნესპროგრამა'), tech: 'React, TypeScript, Supabase, PostgreSQL, OpenAI',
      title: t('From booking to follow-up in one workspace', 'ჯავშნიდან კლიენტთან დაკავშირებამდე ერთ სივრცეში'),
      blurb: t('A booking calendar, CRM and AI assistant for small teams.', 'ჯავშნების კალენდარი, CRM და AI ასისტენტი მცირე გუნდებისთვის.'),
      problem: t('A booking creates more work than a calendar entry. Someone has to find the client record, assign the next task and check whether it happened.',
        'ჯავშნის კალენდარში დამატების შემდეგ თანამშრომელმა კლიენტის მონაცემები უნდა მოძებნოს, შემდეგი დავალება გადაანაწილოს და მის შესრულებას ადევნოს თვალი.'),
      action: t('I built SmartBookly around the appointment. I connected bookings, customer records, tasks and team chat, then added an assistant that can find a record or create a task from a request.',
        'SmartBookly-ში ჯავშანს დავუკავშირე კლიენტის მონაცემები, დავალებები და გუნდის ჩატი. შემდეგ დავამატე ასისტენტი, რომელიც მოთხოვნის მიხედვით პოულობს ჩანაწერს ან ქმნის დავალებას.'),
      outcome: t('A team can take an online booking, schedule a follow-up and review activity in the same workspace. The assistant is available in chat, by phone and through Telegram.',
        'გუნდს ერთ სივრცეში შეუძლია ონლაინ ჯავშნის მიღება, მომდევნო ვიზიტის დაგეგმვა და აქტივობის ნახვა. ასისტენტთან დაკავშირება შესაძლებელია ჩატით, ტელეფონით და Telegram-ით.'),
      alt: t('SmartBookly monthly calendar with sample bookings', 'SmartBookly-ის კალენდარი ჯავშნების მაგალითებით')
    },
    {
      slug: 'betsson', name: 'Betsson Group', category: 'teams',
      role: jobs[2].role, field: t('Engineering leadership', 'გუნდის განვითარება'), tech: 'Scrum, Jira, Confluence',
      title: t('From an intern cohort to an independent Scrum team', 'სტაჟიორებისგან ჩამოყალიბებული დამოუკიდებელი Scrum გუნდი'),
      blurb: t('The team I recruited and coached shipped two internal platforms.', 'ჩემ მიერ შერჩეულმა და მომზადებულმა გუნდმა ორი შიდა პლატფორმა დანერგა.'),
      problem: t('At Betsson, I had two goals. Help a group of interns become an independent engineering team and deliver tools that support and recruitment staff could use at work.',
        'Betsson-ში ორი მიზანი მქონდა. მინდოდა, სტაჟიორები დამოუკიდებელ გუნდად ჩამოყალიბებულიყვნენ და მხარდაჭერისა და რეკრუტინგის გუნდებისთვის პრაქტიკული ხელსაწყოები შეექმნათ.'),
      action: t('I recruited and onboarded the interns. In planning sessions, I worked with Product Owners to split requests into small pieces the team could demonstrate. We used reviews to get feedback and retrospectives to change how the team worked.',
        'შევარჩიე სტაჟიორები და სამუშაო გარემოს გავაცანი. დაგეგმვისას Product Owner-ებთან ერთად მოთხოვნებს მცირე, საჩვენებელ ამოცანებად ვყოფდი. სპრინტის ბოლოს უკუკავშირს ვაგროვებდით, რეტროსპექტივაზე კი მუშაობის წესებს ვხვეწდით.'),
      outcome: t('The team delivered a support assessment platform and a recruitment testing system that scores candidates automatically. Members of that first cohort went on to become senior developers.',
        'გუნდმა შექმნა მხარდაჭერის თანამშრომელთა შეფასების პლატფორმა და რეკრუტინგის სისტემა, რომელიც კანდიდატების ტესტებს ავტომატურად აფასებს. გუნდის რამდენიმე წევრი მოგვიანებით უფროსი დეველოპერი გახდა.')
    },
    {
      slug: 'technewslist', name: 'TechNewsList', category: 'ai', url: 'https://technewslist.com/en',
      role: publisher, field: t('AI publishing', 'AI და მედია'), tech: 'React, TypeScript, Supabase, AI agents',
      title: t('Publishing technology news in five languages', 'ტექნოლოგიური სიახლეები ხუთ ენაზე'),
      blurb: t('An AI-assisted newsroom with editorial checks across five languages.', 'AI-ზე დაფუძნებული რედაქცია და მასალების გადამოწმება ხუთ ენაზე.'),
      problem: t('One story can have a finished English article, an incomplete translation and a social post still waiting to go out. A single “published” status hides that distinction.',
        'ერთი სტატიის ინგლისური ვერსია შეიძლება უკვე მზად იყოს, თარგმანი კი ჯერ დაუმთავრებელი. სოციალური ქსელის პოსტიც შეიძლება თავის რიგს ელოდებოდეს. ერთი სტატუსით ამ ყველაფერს ვერ დაინახავ.'),
      action: t('I defined separate checks for research, drafting, translation and distribution. I set rules for when an AI agent should pause for review and when it can continue to the next step.',
        'კვლევის, ტექსტის მომზადების, თარგმნისა და გავრცელების ეტაპებისთვის ცალ-ცალკე განვსაზღვრე შემოწმების წესები. გავწერე, როდის უნდა დაელოდოს AI აგენტი ადამიანის შეფასებას და როდის შეუძლია მუშაობის გაგრძელება.'),
      outcome: t('TechNewsList publishes in five languages. I can check which edition or translation needs attention and review reader traffic separately from automated visits.',
        'TechNewsList ხუთ ენაზე ქვეყნდება. ვხედავ, რომელ გამოშვებას ან თარგმანს სჭირდება გადამოწმება. მკითხველების ვიზიტებს ბოტების აქტივობისგან ცალკე ვაანალიზებ.'),
      alt: t('TechNewsList technology news homepage', 'TechNewsList-ის ტექნოლოგიური სიახლეების გვერდი')
    },
    {
      slug: 'hrhubly', name: 'HRHubly', category: 'product', url: 'https://www.hrhubly.com/',
      role: founder, field: t('Recruitment software', 'რეკრუტინგი'), tech: 'React, TypeScript, Supabase',
      title: t('Keeping candidate assessments with the application', 'კანდიდატის განაცხადი და შეფასება ერთ სივრცეში'),
      blurb: t('Custom hiring tests, automated scoring and candidate tracking.', 'კანდიდატების შერჩევა, ტესტების შექმნა და ავტომატური შეფასება.'),
      problem: t('Recruiters need to know which candidates have taken a test, how they scored and who needs a follow-up. Separate forms and spreadsheets make that difficult to see.',
        'რეკრუტერს უნდა შეეძლოს სწრაფად გაარკვიოს, ვინ გაიარა ტესტი, რა ქულა მიიღო და ვისთან არის საჭირო დაკავშირება. ცალკეულ ფორმებსა და ცხრილებში ამის მოძიება რთულია.'),
      action: t('I built a test editor for timed assessments with text, images and multiple-choice questions. I connected test assignments and results to the candidate pipeline.',
        'შევქმენი დროში შეზღუდული ტესტების რედაქტორი ტექსტური, სურათიანი და არჩევითპასუხიანი კითხვებისთვის. ტესტების გაგზავნა და შედეგები კანდიდატის პროფილს დავუკავშირე.'),
      outcome: t('Recruiters can assign assessments in bulk, compare scores and export reports for hiring managers. The hiring team makes the final decision.',
        'რეკრუტერებს შეუძლიათ ტესტების ერთდროულად გაგზავნა, ქულების შედარება და ანგარიშების ექსპორტი. საბოლოო გადაწყვეტილებას შერჩევის გუნდი იღებს.'),
      alt: t('HRHubly recruitment platform homepage', 'HRHubly-ის მთავარი გვერდი')
    },
    {
      slug: 'sportsbriefly', name: 'SportsBriefly', category: 'ai', url: 'https://sportsbriefly.com/en',
      role: publisher, field: t('Sports media', 'სპორტული მედია'), tech: t('AI agents, publishing APIs, video automation', 'AI აგენტები, გამოქვეყნების API-ები, ვიდეოს ავტომატიზაცია'),
      title: t('A sports briefing for a three-minute break', 'სპორტული ამბები სამ წუთში'),
      blurb: t('Daily sports coverage across articles, social posts and video.', 'ყოველდღიური სპორტული ამბები სტატიების, პოსტებისა და ვიდეოების სახით.'),
      problem: t('A match result has a short shelf life. A delayed video or social post can hold up an otherwise complete edition if every format shares the same deadline and status.',
        'მატჩის შედეგი სწრაფად ძველდება. თუ ყველა ფორმატს საერთო ვადა და სტატუსი აქვს, დაგვიანებულმა ვიდეომ ან პოსტმა შეიძლება მთელი გამოშვება შეაფერხოს.'),
      action: t('I designed the daily workflow around separate article, social and video steps. Each has its own checks, so I can tell what was drafted, what was sent and what actually went live.',
        'სტატიების, სოციალური პოსტებისა და ვიდეოების მომზადება ერთმანეთისგან გავმიჯნე. თითოეულ ეტაპზე ცალკე ვამოწმებ, რა მომზადდა, რა გაიგზავნა და რა გამოქვეყნდა.'),
      outcome: t('Readers can scan scores, fixtures and the day’s main stories in a short briefing. I can investigate an incomplete video or post without resending the whole edition.',
        'მკითხველი მოკლე მიმოხილვაში ნახულობს ანგარიშებს, განრიგსა და დღის მთავარ ამბებს. შემიძლია ცალკე შევამოწმო შეფერხებული ვიდეო ან პოსტი მთელი გამოშვების ხელახლა გაგზავნის გარეშე.'),
      alt: t('SportsBriefly scoreboard and fixtures', 'SportsBriefly-ის შედეგები და მატჩების განრიგი')
    },
    {
      slug: 'anania-tv', name: 'ANANIA TV Hub', category: 'product',
      role: t('Independent developer', 'დამოუკიდებელი დეველოპერი'), field: t('Android app', 'Android აპლიკაცია'), tech: 'Android, MediaPlayer, Picture-in-Picture',
      title: t('Taking a video offline without losing playback controls', 'ვიდეოს მართვა ინტერნეტის გარეშეც'),
      blurb: t('An Android player with offline video, subtitles and picture-in-picture.', 'Android ვიდეოპლეერი ოფლაინ რეჟიმით, სუბტიტრებითა და მცურავი ფანჯრით.'),
      problem: t('I wanted saved videos to behave like streamed ones, including when I switched apps, changed playback speed or turned on subtitles.',
        'მინდოდა, შენახული ვიდეოს ყურებისას ისევე შემძლებოდა სხვა აპში გადასვლა, სიჩქარის შეცვლა და სუბტიტრების ჩართვა, როგორც ონლაინ რეჟიმში.'),
      action: t('I worked on the handoff between the full player, mini-player and Android picture-in-picture. On a Galaxy phone I traced playback interruptions to the moment the video switched display surfaces.',
        'ვიმუშავე სრულ ეკრანს, მინი-პლეერსა და Android-ის მცურავ ფანჯარას შორის გადასვლაზე. Galaxy-ზე ტესტირებისას აღმოვაჩინე, რომ ვიდეოს ჩვენება ფანჯრის შეცვლის მომენტში წყდებოდა.'),
      outcome: t('On-device tests covered offline playback, subtitle changes, seeking and switching between the mini-player at 2× speed and picture-in-picture. This is a personal project.',
        'ტელეფონზე შევამოწმე ოფლაინ დაკვრა, სუბტიტრების შეცვლა, გადახვევა და ორმაგი სიჩქარით მომუშავე მინი-პლეერიდან მცურავ ფანჯარაში გადასვლა. ეს ჩემი პირადი პროექტია.')
    }
  ]
  return { lang, t, name, first, last, role, coach, title, description, intro, available, city, languages,
    jobs, education, teaching, categories, projects, summary }
}
