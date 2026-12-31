"use client";

import React from "react";
import { Lock } from "lucide-react";
import {
  LegalCode,
  LegalDocument,
  LegalLink,
  type LegalSection,
} from "../../../src/components/ui/legal-document";

const SECTIONS: LegalSection[] = [
  {
    heading: "Guest play",
    body: (
      <p>
        <LegalLink href="/play/signal-run">Signal Run</LegalLink> does not require an account,
        wallet or email address. Its gameplay runs locally in your browser. Loading the site still
        involves ordinary web requests; guest play does not mean anonymous browsing.
      </p>
    ),
  },
  {
    heading: "Wallet-backed profiles",
    body: (
      <div className="space-y-3">
        <p>
          Wallet sign-in uses a signed challenge instead of a password. The backend code reserves a
          profile containing the public wallet address and profile timestamps; it can also store a
          username and an age-confirmation timestamp. These fields are returned by the public
          profile API. A public wallet address and username may identify the same person across
          services.
        </p>
        <p>
          Optional Telegram linking can store a handle and user ID. The profile API returns these
          linked identifiers only to the authenticated owner, not in the public profile response.
          The backend architecture also includes session, transaction history and audit records.
          These are separate from the public ledger.
        </p>
      </div>
    ),
  },
  {
    heading: "Browser storage and controls",
    body: (
      <div className="space-y-3">
        <p>
          The dashboard can store preferences, recent wallet addresses, drafts and other local
          context in browser <LegalCode>localStorage</LegalCode> or{" "}
          <LegalCode>sessionStorage</LegalCode>. Local data may persist between visits.
        </p>
        <p>
          <LegalLink href="/settings">Settings</LegalLink> can reset the dashboard context for this
          tab only. Clearing browser site data removes local records, not backend records or public
          ledger entries.
        </p>
      </div>
    ),
  },
  {
    heading: "Public ledger records",
    body: (
      <p>
        Transactions submitted to Stellar can expose public addresses, transaction hashes and
        contract activity on the ledger. A public address is not a guarantee of anonymity.
        Clearing browser storage cannot remove public ledger history.
      </p>
    ),
  },
  {
    heading: "Verification and scope",
    body: (
      <p>
        The <LegalLink href="/verify">verifier</LegalLink> checks supported commit-reveal evidence.
        It is not a guarantee of every game or service. This page describes the application code
        and does not establish a complete privacy notice, hosting-log retention policy or verified
        deployment behavior.
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalDocument
      icon={<Lock />}
      title="Privacy & Data Architecture"
      meta="How guest play, wallet profiles, browser storage and public ledger records differ."
      sections={SECTIONS}
    />
  );
}
