export interface ProjectLanguageSettings {
  narration: string;
  subtitles: string[];
}

export class Project {
  constructor(
    private readonly id: string,
    private name: string,
    private persona: string | null,
    private targetDuration: number,
    private languages: ProjectLanguageSettings,
    private readonly createdAt: Date,
    private updatedAt: Date
  ) {}

  getId(): string {
    return this.id;
  }

  getName(): string {
    return this.name;
  }

  getPersona(): string | null {
    return this.persona;
  }

  getTargetDuration(): number {
    return this.targetDuration;
  }

  getLanguages(): ProjectLanguageSettings {
    return this.languages;
  }

  getCreatedAt(): Date {
    return this.createdAt;
  }

  getUpdatedAt(): Date {
    return this.updatedAt;
  }

  updateName(name: string): void {
    this.name = name;
    this.updatedAt = new Date();
  }

  updatePersona(persona: string | null): void {
    this.persona = persona;
    this.updatedAt = new Date();
  }

  updateTargetDuration(duration: number): void {
    if (duration <= 0) {
      throw new Error('Target duration must be positive');
    }
    this.targetDuration = duration;
    this.updatedAt = new Date();
  }

  updateLanguages(languages: ProjectLanguageSettings): void {
    this.languages = languages;
    this.updatedAt = new Date();
  }
}