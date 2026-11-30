// The timeline and its CSS must use the same unit. On phones innerHeight
// changes as browser chrome opens/closes, while 100svh stays fixed. Dividing
// a long pinned scene by innerHeight could rewind it by more than a screen.
let stage = null

export const storyHeight = () => {
  if (!stage?.isConnected) stage = document.querySelector('[data-story-viewport]')
  return stage?.clientHeight || window.innerHeight
}
