// The two main GUC ushering events. A null detail shows as "To be announced":
// fill one in only once it has been confirmed.
export interface UsheringEvent {
  id: 'graduation' | 'orientation'
  title: string
  date: string | null
  location: string | null
  whoCanJoin: string | null
  howToSignUp: string | null
  deadline: string | null
  organiser: string | null
}

const unknown = {
  date: null,
  location: null,
  whoCanJoin: null,
  howToSignUp: null,
  deadline: null,
  organiser: null,
}

export const usheringEvents: UsheringEvent[] = [
  { id: 'graduation', title: 'Graduation Ushering', ...unknown },
  { id: 'orientation', title: 'Orientation Ushering', ...unknown },
]
