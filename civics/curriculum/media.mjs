// A handoff flag only. This module never starts a recording or changes a remote file.
function reviewed(entries, first) {
  const required = Array.from({length:5}, (_,i) => 'EPC'+String(i+first).padStart(3,'0'));
  return Array.isArray(entries) && entries.length === required.length &&
    required.every((id, i) => entries[i]?.id === id &&
      entries[i].status === 'pass' && entries[i].driveVerified === true);
}
export const readyForB02 = entries => reviewed(entries, 1);
export const readyForB03 = entries => reviewed(entries, 6);
export const readyForB04 = entries => reviewed(entries, 11);
