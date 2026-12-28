export interface FaqItem {
  question: string;
  displayTitle: string;
  description: string;
}

export const FAQS: FaqItem[] = [
  {
    question: "What is SnapFlix?",
    displayTitle: "🤔 What is SnapFlix?",
    description:
      "SnapFlix is a streaming catalog platform designed to help you discover and explore movies and TV shows effortlessly, with an immersive cinema-inspired viewing experience.",
  },
  {
    question: "How does SnapFlix work?",
    displayTitle: "❓ So what do we actually do?",
    description:
      "Well, let me tell you what we don’t do: we definitely don’t illegally host our files. We do not store any copyright-protected content on our website. Any linked content is stored only in third-party websites. This is a promotional website only. All files placed here are for introducing purpose. We highly ENCOURAGE users to BUY the CDs or DVDs of the movie or the music they like.",
  },
  {
    question: "Are there any ads on SnapFlix?",
    displayTitle: "📢 Are there any ads on SnapFlix?",
    description:
      "SnapFlix may display limited, lightweight ads to help cover server and hosting costs and keep the platform running free for everyone. We try to keep ads as minimal and non-intrusive as possible so your browsing and viewing experience stays smooth.",
  },
  {
    question: "What if streaming speed is slow or videos do not play?",
    displayTitle: "🐌 Streaming speed is slow or all videos do not play",
    description:
      "When you go on the page with the episode, in 99% of the cases there is a video player. What you have to do is click the Play button, of course. If it does not work (Don’t be judgmental! Everybody makes mistakes!), just click on the Servers you see on the top right of your device. You will get a list of servers [Vidlink, VidSrc etc.] Try choosing different server, it will definitely solve the problem.",
  },
  {
    question: "Can I download videos from SnapFlix?",
    displayTitle: "😁 I want to download video",
    description:
      "Since we don't store any files, so we don't have any download feature here. All files found on this site have been collected from various sources across the web and are believed to be in the public domain.",
  },
  {
    question: "Is it safe to stream on this website?",
    displayTitle: "😟 Is it safe to stream in this website?",
    description:
      "This website is undoubtedly safer to stream, however downloading, uploading is illegal. You will not get into any trouble while using our website. It's highly not recommended to download the files and share them to the public, It might get you in trouble.",
  },
];
