// How the player's company grows. `earned` is all the money ever earned, in dollars, so
// spending never lowers a rank. `message` is what a client writes when the company gets
// there. To add a rank, add a line. What each rank adds to random jobs is in jobs.js.
export const RANKS = [
  { earned: 0, name: 'One-person crew', message: { from: 'Vera, 3 Home Street', text: 'You clean streets? Please start with ours!' } },
  { earned: 500, name: 'Local cleaners', message: { from: 'Milo, the baker', text: 'People stop to look at my clean wall. Then they buy bread.' } },
  { earned: 1500, name: 'Neighborhood company', message: { from: 'The residents’ group', text: 'We voted. You are our cleaners now.' } },
  { earned: 4000, name: 'City contractor', message: { from: 'City hall', text: 'We like your work. Expect bigger jobs from us.' } },
  { earned: 10000, name: 'Official city crew', message: { from: 'The mayor', text: 'The city has not looked this good since I was a child. Thank you.' } },
];

// After the last rank, a numbered one comes every time this much more is earned.
export const NEXT_RANK_EVERY = 5000;

// The numbered ranks take turns with these.
export const LATER_MESSAGES = [
  { from: 'A tourist', text: 'I took photos of your streets, not of the castle.' },
  { from: 'Vera, 3 Home Street', text: 'I still tell everyone that you started with our street.' },
  { from: 'City hall', text: 'Other cities keep asking for your number. We won’t share it.' },
];
