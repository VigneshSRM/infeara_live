// The support model, written once. The SLA page explains it in full and the managed IT page
// summarises it; both read this file, so a definition cannot say one thing on one page and
// something else on the other. Import-free, so the unit tests can load it as it is.
//
// What is deliberately not here: minutes to acknowledge, hours to resolve, update intervals. They
// are set per client in the signed service schedule, and a number published here would be wrong for
// every contract it did not describe.

export type Severity = {
  level: string;
  label: string;
  definition: string;
  response: string;
};

export const severities: readonly Severity[] = [
  {
    level: "Priority 1",
    label: "Critical",
    definition: "A business-critical system is unavailable, or an active security incident is affecting operations.",
    response: "Immediate triage during contracted hours, with all available resource assigned and updates at agreed intervals until service is restored.",
  },
  {
    level: "Priority 2",
    label: "Major",
    definition: "A critical system is severely degraded, or a group of users cannot perform essential work.",
    response: "Triage at notification, workaround pursued first, resolution target agreed and recorded in the ticket.",
  },
  {
    level: "Priority 3",
    label: "Standard",
    definition: "An individual user or non-critical system is affected, with a reasonable workaround available.",
    response: "Handled in severity order during contracted hours, with the target stated in the service schedule.",
  },
  {
    level: "Priority 4",
    label: "Request",
    definition: "A change, advisory question, procurement request or scheduled task.",
    response: "Planned and scheduled, with an owner and a date agreed before work starts.",
  },
];

export const escalationSteps: readonly { title: string; detail: string }[] = [
  { title: "First-line engineer", detail: "Acknowledges, classifies and starts diagnosis." },
  { title: "Service owner", detail: "Informed on Priority 1 and on any incident breaching its target." },
  { title: "Engineering lead", detail: "Engaged when the fix needs design or cross-discipline work." },
  { title: "Management review", detail: "A joint review with the client when a target is missed or a risk changes." },
];

/** What the monthly report contains. A quarterly service review covers trends, risks and the improvement plan. */
export const monthlyReport: readonly string[] = [
  "Incidents by severity and status",
  "Response and resolution against target",
  "Patch compliance and exceptions",
  "Backup completion and restore tests",
  "Changes completed and planned",
  "Open risks and recommended sequence",
];
