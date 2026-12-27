// All public-site copy lives here so it can be edited without touching layout code.
// Rules for this site: talks are unbranded. Never name a vaccine company, brand or product, and
// never present Nate as speaking for one.
// Voice: Nate speaks for himself ("I") everywhere on the site. The exceptions are the bios and the
// host's introduction, which other people copy or read aloud, plus search descriptions and alt text.

export const site = {
  name: 'Nate Landon',
  basedIn: "I'm based in Dallas, Texas, and I speak in person across the US and virtually.",
}

export type Hero = { lines: string[]; subline: string }

// Home page headline. To switch, replace `hero` with one of `heroAlternatives` below.
export const hero: Hero = {
  lines: ['I wanted to be a park ranger.', 'At 24, I lost my leg.', 'At 28, I got the flat hat.'],
  subline: 'Former park ranger. Speaker on resilience and mental health.',
}

// Other headlines considered (December 2026), kept in case Nate wants to change it.
export const heroAlternatives: Record<string, Hero> = {
  // The original version. Retired: it reads as if the arch falling cost Nate his leg.
  original: {
    lines: ['Wall Arch fell.', 'I lost my leg.', 'The park and I are still here.'],
    subline: 'Nate Landon is a former National Park Ranger who speaks about resilience and mental health.',
  },
  // Leads with the dream rather than the loss. Check the age: ranger job in 2009 at about 28.
  sixYearOldsDream: {
    lines: ['At six, I decided to become a park ranger.', 'At 24, I nearly died.', 'At 28, I put on the flat hat.'],
    subline: 'Nate Landon speaks about resilience, recovery and mental health.',
  },
  // Echoes the "How Are You, Really?" talk; strongest for mental health and hospital audiences.
  noOneAsked: {
    lines: ['Everyone told me how well I was doing.', 'No one asked how I was.'],
    subline: 'Nate Landon is a former park ranger and a speaker on mental health and recovery.',
  },
  // From physical therapy; lines up with the resilience talk.
  stepsYouCanCount: {
    lines: ['Two steps.', 'Then ten. Then forty-two.', 'Then a mile and a half.'],
    subline: "Nate Landon, former National Park Ranger, on rebuilding a life you didn't plan.",
  },
  // Quietest; lets the photo carry the page.
  stillHere: {
    lines: ['Still here.'],
    subline:
      'Former park ranger Nate Landon on resilience, recovery, and the question that changed everything: "How are you, really?"',
  },
}

export type Talk = {
  slug: 'how-are-you-really' | 'still-here' | 'lose-a-limb'
  title: string
  theme: string
  summary: string
  story: string
  takeaways: string[]
  audiences: string
  /** `focus` is the CSS object-position that keeps the subject in frame when cropped. */
  photo: { src: string; alt: string; focus: string }
}

export const talks: Talk[] = [
  {
    slug: 'still-here',
    title: 'The Park and I Are Still Here',
    theme: 'Resilience',
    summary:
      'At 24, a sudden illness took my leg and the career I had wanted since I was six. Four years later I was a National Park Ranger.',
    story:
      'This is the talk about rebuilding a life when the plan is gone. I share how physical therapy went from two steps to a mile and a half, why I turned down the electric wheelchair, and what it felt like to stand at Delicate Arch again after Wall Arch had fallen and my leg was gone.',
    takeaways: [
      'Measure progress in steps you can count, not in how far you are from where you were.',
      "Decide which limits are yours and which ones are other people's expectations.",
      'Accept help without giving up the goal: note-takers, friends who read aloud, a cat who never left my side.',
      "Change isn't the end of the story. Parks change, people change, and both endure.",
    ],
    audiences: 'Companies, conferences, schools and universities, and community groups.',
    photo: { src: '/images/slickrock-hike.jpg', alt: 'Nate hiking with trekking poles across red slickrock at sunset', focus: '50% 60%' },
  },
  {
    slug: 'how-are-you-really',
    title: 'How Are You, Really?',
    theme: 'Mental health and recovery',
    summary:
      'For six years after my illness, everyone told me how well I was doing. Nobody asked how I was. This talk is about the difference.',
    story:
      'The physical recovery was hard, but the mental one was harder: years of depression, anger and isolation hidden behind a brave face. I talk honestly about what helped, what made things worse, and what happened the day a new friend in Yellowstone asked me how I was and meant it.',
    takeaways: [
      'Why "you\'re doing great" can leave people more alone, and what to say instead.',
      'How to ask a question that invites a real answer, then listen to it.',
      'Making room to grieve, even years later, and why that took me so long.',
      'Living with survivor\'s guilt by living for the people who aren\'t here.',
    ],
    audiences:
      'Hospitals and care teams, patient and family groups, employee wellbeing programs, and colleges.',
    photo: { src: '/images/canyon-overlook.jpg', alt: 'Nate sitting alone on red rock, looking out over a wide canyon', focus: '75% 50%' },
  },
  {
    slug: 'lose-a-limb',
    title: 'If You Had to Lose a Limb',
    theme: 'Healthcare and prevention',
    summary:
      'A firsthand account of meningococcal disease, from a layover in Detroit to amputations, a kidney transplant and twenty years of recovery, for the people who work to prevent it.',
    story:
      "I open with a question: if you had to lose a limb, which one would you choose? Then I tell the story of the day that choice was made for me. This talk gives healthcare audiences the patient's view of a rare, fast-moving disease and its lifelong effects, physical, mental and financial, and closes with why the everyday work of prevention matters, even when you never see the results. It carries no company or product messaging.",
    takeaways: [
      "What meningococcal disease looks like from the patient's side, from the first symptoms to the years after.",
      'Why a rare disease still matters: its effects last a lifetime.',
      'The mental health toll that follows the physical recovery, and how care teams can ask about it.',
      'Why prevention work counts even when you never learn whose life it changed.',
    ],
    audiences:
      'Hospitals and clinics, public health departments, immunization and infectious disease conferences, and nursing, medical and pharmacy schools.',
    photo: { src: '/images/portrait-canyon.jpg', alt: 'Nate in a dark hat and jacket in a red rock canyon at sunset', focus: '50% 30%' },
  },
]

export const formats = [
  { name: 'Keynote', detail: '45 to 60 minutes, with time for questions.' },
  { name: 'Breakout or workshop', detail: '60 to 90 minutes, with discussion built in.' },
  { name: 'Virtual', detail: 'Live on your platform, either format.' },
]

export type PastTalk = { event: string; detail?: string }

// Independent talks only. `detail` is optional: year, talk or topic, and format, e.g. '2024, virtual'.
export const pastTalks: PastTalk[] = [
  { event: 'Wyoming Immunization Conference', detail: '2025' },
  { event: "Sierra's Race Against Meningitis", detail: '2025' },
  { event: 'Brigham City Museum', detail: '“The Bison of Yellowstone,” 2014' },
]

export const pastTalksIntro =
  "As a National Park Ranger, I wrote and gave hundreds of talks for park visitors. I've also spoken at:"

export type Milestone = { year: string; title: string; body: string }

export const story: Milestone[] = [
  {
    year: '1987',
    title: 'The flat hat',
    body: "I grew up in Fresno, California. On my first camping trip in Kings Canyon, a ranger rode past our campsite on horseback, and at six years old I knew exactly what I wanted to be. I spent the next eighteen years reading about parks, memorizing trail maps and going to every campfire program I could.",
  },
  {
    year: '2005',
    title: 'The last fun thing with both legs',
    body: "By 24 I was studying environmental studies at the University of Utah, teaching swing dance and singing with bands. In April 2005 my team won the National Model Arab League championship in Washington, D.C. I stayed an extra day to go dancing at Glen Echo Park. The next morning, waiting for my connection in Detroit, I felt cold and shaky. Strangers kept asking if I was okay. An ambulance took me to the nearest hospital, and that night I fell asleep and didn't wake up for nine days.",
  },
  {
    year: '2005',
    title: 'Waking up',
    body: 'I had meningococcal meningitis and sepsis. My family had been told I probably wouldn\'t survive, and then that I would never come out of the coma. They played my favorite music and talked to me anyway. When I woke up, the doctor started visiting each day to tell me which part of my body I would lose next. In the end I lost my left leg below the knee, all the toes on my right foot, two fingers on my left hand and parts of three on my right, and I went deaf in my left ear. My kidneys failed, and I was on dialysis for over a year until a transplant.',
  },
  {
    year: '2005',
    title: 'Two steps, then forty-two',
    body: "Doctors offered me an electric wheelchair and told me I might never walk again. I took a manual one to build strength. Physical therapy started at two steps on a walker, then ten, then forty-two. The day I walked out of the clinic on my new prosthetic leg, I kept going until my body gave out. The physical therapist's measuring wheel said a mile and a half.",
  },
  {
    year: '2006',
    title: 'The harder recovery',
    body: 'I put on a brave face for everyone, and behind it I fell into years of depression and anger. I pushed away the people who loved me most. What kept me going was nature, volunteering for environmental groups, and my cat, Tig. Finishing my degree took three more years, with note-takers, friends who read aloud to me, and comic books to help my brain relearn reading. I went on to earn a master\'s degree from Stephen F. Austin State University.',
  },
  {
    year: '2009',
    title: 'Ranger',
    body: 'Four years after I got sick, Dinosaur National Monument called to offer me my first job as a National Park Ranger. Two years later I was working in my dream park, Yellowstone, watching grizzly bears all summer and teaching visitors about them. That summer a new friend asked me how I was really doing. For the first time, I told someone the truth, and I finally started therapy.',
  },
  {
    year: '2011',
    title: 'Still here',
    body: 'That October I went back to Arches and hiked the last trail I had walked on two legs, to Delicate Arch. Wall Arch had fallen since I saw it last. My leg was gone too. But the park and I were still here. More than thirty surgeries later, I still live with the effects every day, and I speak so that other people facing a life they didn\'t plan know they can keep going.',
  },
]

export const bios = {
  short:
    'Nate Landon is a former National Park Ranger and a speaker on resilience and mental health. At 24, a sudden illness put him in a coma for nine days and cost him his left leg. Four years later he was a ranger, and he later worked in Yellowstone. As a ranger, he wrote and gave hundreds of talks for park visitors. He is based in Dallas, Texas.',
  long:
    "Nate Landon is a former National Park Ranger and a speaker on resilience, recovery and mental health. In 2005, days after winning the National Model Arab League championship, the 24-year-old University of Utah student fell ill on a layover in Detroit. Strangers in the airport noticed he didn't look well, and he was taken to a hospital, where he was found to have meningococcal meningitis and sepsis. He spent nine days in a coma, lost his left leg below the knee, the toes on his right foot and fingers on both hands, went deaf in one ear, and needed a kidney transplant. Doctors told him he might never walk again. He walked a mile and a half on his first serious day on a prosthetic leg, finished his degree, earned a master's degree from Stephen F. Austin State University, and in 2009 achieved his childhood dream of becoming a National Park Ranger, later serving in Yellowstone. As a ranger, he wrote and gave hundreds of talks for park visitors. Nate speaks openly about the physical and mental sides of recovery, and about what it means to really ask someone how they are. He lives in Dallas, Texas.",
}

export const introScript =
  "Our next speaker decided at six years old, watching a ranger ride through a campground in Kings Canyon, that he would become a National Park Ranger. At 24 he was on his way, until a sudden illness put him in a coma for nine days. He woke up to lose his left leg, the toes on his right foot, fingers on both hands, and the hearing in one ear. Doctors said he might never walk again. Four years later he was wearing the flat hat, and he went on to work in Yellowstone. He's here today to talk about what it really takes to keep going when the life you planned is gone. Please welcome Nate Landon."

export const mediaPhotos = [
  { src: '/images/ranger.jpg', alt: 'Nate in his National Park Service ranger uniform and flat hat', label: 'In ranger uniform' },
  { src: '/images/headshot-relaxed.jpg', alt: 'Nate smiling in a patterned shirt', label: 'Headshot' },
  { src: '/images/portrait-fedora.jpg', alt: 'Close portrait of Nate in a brown fedora and glasses', label: 'Portrait in a fedora' },
  { src: '/images/delicate-arch.jpg', alt: 'Nate smiling in front of Delicate Arch', label: 'At Delicate Arch' },
  { src: '/images/portrait-canyon.jpg', alt: 'Nate in a dark hat and jacket in a red rock canyon at sunset', label: 'Canyon at sunset' },
  { src: '/images/under-the-arch.jpg', alt: 'Nate standing beneath a large sandstone arch', label: 'Beneath a sandstone arch' },
]

export const techNeeds = [
  'A wireless microphone, lavalier or headset, so hands stay free.',
  'A projector and screen with an HDMI connection, plus a wireless slide clicker.',
  'A confidence monitor at the front of the stage, if available.',
  'A sound and slide check at least 30 minutes before the session, with a technician present.',
  'Stage access by ramp, or by stairs with a handrail.',
  'For virtual events: the platform link and presenter instructions in advance, and a technical rehearsal.',
]
