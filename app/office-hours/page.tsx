import type { Metadata } from 'next';
import OfficeHoursForm from './OfficeHoursForm';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Office Hours',
  description: 'Monthly group office hours for junior and new-grad tech folks.',
  openGraph: {
    title: 'Office Hours · Christopher Mann',
    description: 'Monthly group office hours for junior and new-grad tech folks.',
    type: 'website',
  },
};

// The page itself is static; only the form's POST reaches a server function.
export const dynamic = 'force-static';

export default function OfficeHoursPage() {
  return (
    <main id="main" className={styles.main}>
      <h1>Office hours</h1>
      <p className={styles.lede}>
        For junior and new-grad tech folks. Once a month I host a group session, 60 to 90
        minutes, where we talk through whatever you&apos;re stuck on or curious about.
      </p>
      <p>
        Tell me a little about yourself and what you&apos;re after. I read every application
        and I&apos;ll email you either way.
      </p>
      <OfficeHoursForm />
    </main>
  );
}
