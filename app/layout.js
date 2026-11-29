import { Poppins, Roboto } from "next/font/google";
import '@/assets/icons/styles.css';
import "@/styles/main.scss";
import { FRONTEND_URL, NAME } from "@/constant/apiEndpoint";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import { AppProvider } from "@/context/AppContext";

const poppins = Poppins({ 
  subsets: ["latin"], 
  weight: ["400", "700"]
});

const roboto = Roboto({ 
  subsets: ["latin"], 
  weight: ["400", "700"]
});

export const metadata = {
  title: `${NAME} | best place to find your need`,
  description: `Welcome to ${NAME}. We are upcoming best ecommerce solution in Bangladesh. Stay tuned for more updates.`,
  icons: {
    icon: '/favicon.png',
    apple: '/apple-touch-icon.png',
    other: [
      {
        rel: 'icon',
        url: '/favicon-32x32.png',
      },
    ],
  },
  authors: [{ name: `${NAME} Team`, url: FRONTEND_URL }],
  keywords: [],
  applicationName: NAME,
  generator: NAME,
  metadataBase: new URL(FRONTEND_URL),
  openGraph: {
    title: NAME,
    description: '',
    url: FRONTEND_URL,
    siteName: NAME,
    images: [
      {
        url: '/image/og.png',
        width: 1200,
        height: 630,
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: "summary_large_image",
    title: NAME,
    description: "",
    images: ["/image/og.png"]
  }
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>

        {/* <Script
          id="json-ld-schema"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              "name": NAME,
              "url": FRONTEND_URL,
            }),
          }}
        /> */}

      </head>
      <body className={`${poppins.className} ${roboto.className}`}>
        {/* <main
          style={{
            display: 'flex',
            flexDirection: 'column',
            // rowGap: '10px',
            minHeight: '100vh',
            // backgroundColor: '#E5E4E2'
          }}>
          <Navbar />
          <section
            style={{
              display: 'flex',
              flexDirection: 'column',
              flexGrow: '1',
              // background: '#E5E4E2'
            }}
          >
            {children}
          </section>
          <Footer />
        </main> */}
        <main>
          <AppProvider>
            {children}
          </AppProvider>
        </main>
      </body>
    </html>
  );
}
