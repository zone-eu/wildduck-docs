import React from 'react';
import clsx from 'clsx';
import Head from '@docusaurus/Head';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useBaseUrl from '@docusaurus/useBaseUrl';
import styles from './index.module.css';
import HomepageFeatures from '@site/src/components/HomepageFeatures';
import Heading from '@theme/Heading';

function HomepageHeader() {
    const { siteConfig } = useDocusaurusContext();
    const mascot = useBaseUrl('/img/sprites/logo.png');

    return (
        <header className={styles.heroBanner}>
            <div className={clsx('container', styles.heroLayout)}>
                <div>
                    <Heading as="h1" className={styles.heroTitle}>
                        {siteConfig.title}
                    </Heading>
                    <p className={styles.heroSubtitle}>{siteConfig.tagline}</p>
                    <div className={styles.buttons}>
                        <Link className="button button--primary" to="/docs/getting-started/introduction">
                            Get Started
                        </Link>
                        <Link className={clsx('button', styles.secondaryButton)} to="/docs/category/wildduck-api">
                            API Reference
                        </Link>
                    </div>
                </div>
                <div className={styles.heroArt}>
                    <img src={mascot} alt="" width="271" height="307" />
                </div>
            </div>
        </header>
    );
}

export default function Home() {
    const { siteConfig } = useDocusaurusContext();
    return (
        <Layout title={`${siteConfig.title}`} description="WildDuck is a scalable no-SPOF IMAP/POP3 mail server">
            <Head>
                <meta name="algolia-site-verification" content="32E615925C237CCD" />
            </Head>
            <HomepageHeader />
            <main>
                <HomepageFeatures />
            </main>
        </Layout>
    );
}
