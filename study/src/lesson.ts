export type LessonSection = {
  heading: string;
  points: string[];
};

export type Check = {
  id: string;
  prompt: string;
  answer: string;
};

export type Lesson = {
  topicId: string;
  intro: string;
  sections: LessonSection[];
  checks: Check[];
};

export type LessonProgress = {
  read: boolean;
  cleanRounds: number;
};
