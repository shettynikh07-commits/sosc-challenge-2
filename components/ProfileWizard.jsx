"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Icon } from "./Icon";
import {
  DEMO_PROFILE,
  GOALS,
  INTERESTS,
  LANGUAGES,
  LEVELS,
  TIME_OPTIONS,
  getGoal,
  getInterest,
  getLanguage,
  getLevel,
  getTime,
} from "@/lib/taxonomy";
import { EMPTY_PROFILE, validateProfile } from "@/lib/profile";
import { loadProfile, saveProfile } from "@/lib/storage";

const STEPS = [
  {
    key: "languages",
    kicker: "Step 1 · Your toolbox",
    title: "What do you like to code in?",
    sub: "Pick your strongest language for now. You can change it later.",
  },
  {
    key: "interests",
    kicker: "Step 2 · The fun part",
    title: "What sounds fun to build or fix?",
    sub: "Choose up to four. Go with your gut, not what sounds “impressive”.",
  },
  {
    key: "level",
    kicker: "Step 3 · Your starting line",
    title: "Where are you right now?",
    sub: "There is no wrong answer. This only changes how much hand-holding we look for.",
  },
];

function profileSummary(profile) {
  const language = profile.languages[0] ? getLanguage(profile.languages[0]) : null;
  const interests = profile.interests.map(getInterest).filter(Boolean);
  const level = getLevel(profile.level);
  const time = getTime(profile.time);
  const goal = getGoal(profile.goal);
  return {
    languageLabel: language ? `${language.emoji} ${language.label}` : null,
    interestLabels: interests.map((interest) => `${interest.emoji} ${interest.label}`),
    levelLabel: level ? `${level.emoji} ${level.title}` : null,
    timeLabel: time ? time.label : null,
    goalLabel: goal ? `${goal.emoji} ${goal.label}` : null,
  };
}

function encouragement(profile, step) {
  if (step === 0 && profile.languages.includes("unsure")) {
    return "No language locked in yet? Totally fine — we’ll lead with your interests.";
  }
  if (step === 1 && profile.interests.length >= 3) {
    return "Nice range. We’ll mix your interests so the list does not become an echo chamber.";
  }
  if (step === 2 && profile.level === "first-timer") {
    return "First PR energy. We’ll put projects with guides and starter issues up front.";
  }
  return "Your starter pack is taking shape. You can tweak any choice before we search.";
}

export function ProfileWizard({ starterPack }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState("");
  const [limitNote, setLimitNote] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    if (starterPack?.profile) {
      setProfile(starterPack.profile);
      setNotice(`“${starterPack.title}” loaded. Tweak anything you like before we search.`);
    } else {
      const existing = loadProfile();
      if (existing) {
        setProfile(existing);
        setNotice("Welcome back — we reloaded your last profile. Change anything you want.");
      }
    }
    setHydrated(true);
  }, [starterPack]);

  const summary = useMemo(() => profileSummary(profile), [profile]);

  function clearError(key) {
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function selectLanguage(id) {
    setProfile((current) => ({
      ...current,
      languages: current.languages.includes(id) ? [] : [id],
    }));
    clearError("languages");
  }

  function toggleInterest(id) {
    setLimitNote(false);
    if (profile.interests.includes(id)) {
      setProfile({ ...profile, interests: profile.interests.filter((item) => item !== id) });
    } else if (profile.interests.length >= 4) {
      setLimitNote(true);
    } else {
      setProfile({ ...profile, interests: [...profile.interests, id] });
    }
    clearError("interests");
  }

  function setField(key, value) {
    setProfile((current) => ({ ...current, [key]: value }));
  }

  function validateStep(currentStep) {
    const result = validateProfile(profile);
    if (currentStep === 0 && result.errors.languages) {
      setErrors({ languages: result.errors.languages });
      return false;
    }
    if (currentStep === 1 && result.errors.interests) {
      setErrors({ interests: result.errors.interests });
      return false;
    }
    return true;
  }

  function goNext() {
    if (!validateStep(step)) return;
    if (step < 2) {
      setStep((current) => current + 1);
      setLimitNote(false);
      return;
    }
    submit();
  }

  function goBack() {
    setErrors({});
    setLimitNote(false);
    setStep((current) => Math.max(0, current - 1));
  }

  function submit() {
    const result = validateProfile(profile);
    if (!result.valid) {
      setErrors(result.errors);
      if (result.errors.languages) setStep(0);
      else if (result.errors.interests) setStep(1);
      return;
    }
    const saved = saveProfile(result.profile);
    if (!saved) {
      setErrors({ save: "Your browser blocked local storage. Allow site data and try again." });
      return;
    }
    router.push("/results");
  }

  function applyDemoProfile() {
    const result = validateProfile(DEMO_PROFILE);
    if (!result.valid) return;
    setProfile(result.profile);
    setErrors({});
    saveProfile(result.profile);
    router.push("/results");
  }

  const current = STEPS[step];

  return (
    <main className="profile-page">
      <div className="container">
        <div className="profile-heading">
          <div>
            <span className="eyebrow">
              <Icon name="compass" size={15} /> Build your starter pack
            </span>
            <h1>
              Three tiny questions.
              <br />
              <em>Zero gatekeeping.</em>
            </h1>
          </div>
          <div className="profile-heading-note">
            <span className="scribble-arrow" aria-hidden="true">↳</span>
            <p>No account needed. Your answers stay in this browser unless you choose to sign in.</p>
          </div>
        </div>

        <div className="profile-layout">
          <section className="wizard-card" aria-labelledby="wizard-title">
            <div className="wizard-top">
              <div className="wizard-progress" aria-hidden="true">
                {STEPS.map((item, index) => (
                  <span
                    key={item.key}
                    className={`wizard-progress-segment ${index <= step ? "is-on" : ""}`}
                  />
                ))}
              </div>
              <span className="wizard-count">{step + 1} / 3</span>
            </div>

            {notice && (
              <div className="inline-notice" role="status">
                <Icon name="sparkle" size={15} />
                <span>{notice}</span>
                <button type="button" className="icon-button icon-button-small" aria-label="Dismiss notice" onClick={() => setNotice("")}>
                  <Icon name="x" size={14} />
                </button>
              </div>
            )}

            <div className="wizard-step" key={current.key}>
              <div className="wizard-kicker">{current.kicker}</div>
              <h2 id="wizard-title">{current.title}</h2>
              <p className="wizard-sub">{current.sub}</p>

              {step === 0 && (
                <div className="wizard-panel">
                  <div className="chip-grid language-grid" role="group" aria-label="Choose a language">
                    {LANGUAGES.map((language) => {
                      const selected = profile.languages.includes(language.id);
                      return (
                        <button
                          key={language.id}
                          type="button"
                          className={`chip chip-language ${selected ? "is-selected" : ""} ${language.id === "unsure" ? "chip-unsure" : ""}`}
                          aria-pressed={selected}
                          onClick={() => selectLanguage(language.id)}
                        >
                          <span className="chip-emoji" aria-hidden="true">{language.emoji}</span>
                          <span>{language.label}</span>
                          {selected && <Icon name="check" size={15} />}
                        </button>
                      );
                    })}
                  </div>
                  {errors.languages && <p className="form-error" role="alert">{errors.languages}</p>}
                  <p className="field-hint">
                    Pro tip: pick the language you would happily debug for an evening. You can still
                    explore repositories in other languages later.
                  </p>
                </div>
              )}

              {step === 1 && (
                <div className="wizard-panel">
                  <div className="interest-grid" role="group" aria-label="Choose interests">
                    {INTERESTS.map((interest) => {
                      const selected = profile.interests.includes(interest.id);
                      return (
                        <button
                          key={interest.id}
                          type="button"
                          className={`interest-card accent-${interest.accent} ${selected ? "is-selected" : ""}`}
                          aria-pressed={selected}
                          onClick={() => toggleInterest(interest.id)}
                        >
                          <span className="interest-emoji" aria-hidden="true">{interest.emoji}</span>
                          <span className="interest-text">
                            <strong>{interest.label}</strong>
                            <small>{interest.blurb}</small>
                          </span>
                          <span className="interest-check" aria-hidden="true">
                            {selected ? <Icon name="check" size={15} /> : <span className="interest-plus">+</span>}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="field-row">
                    <span className="field-hint">{profile.interests.length}/4 picked</span>
                    {limitNote && (
                      <span className="form-error form-error-inline" role="alert">
                        Four is the limit for now — unpick one to swap it out.
                      </span>
                    )}
                  </div>
                  {errors.interests && <p className="form-error" role="alert">{errors.interests}</p>}
                </div>
              )}

              {step === 2 && (
                <div className="wizard-panel">
                  <fieldset className="choice-fieldset">
                    <legend>Experience level</legend>
                    <div className="level-grid">
                      {LEVELS.map((level) => {
                        const selected = profile.level === level.id;
                        return (
                          <button
                            key={level.id}
                            type="button"
                            className={`level-card ${selected ? "is-selected" : ""}`}
                            aria-pressed={selected}
                            onClick={() => setField("level", level.id)}
                          >
                            <span className="level-emoji" aria-hidden="true">{level.emoji}</span>
                            <strong>{level.title}</strong>
                            <small>{level.sub}</small>
                            {selected && <span className="level-badge"><Icon name="check" size={13} /> selected</span>}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <fieldset className="choice-fieldset">
                    <legend>How much time feels realistic each week?</legend>
                    <div className="pill-row">
                      {TIME_OPTIONS.map((option) => {
                        const selected = profile.time === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            className={`pill-option ${selected ? "is-selected" : ""}`}
                            aria-pressed={selected}
                            onClick={() => setField("time", option.id)}
                            title={option.sub}
                          >
                            <strong>{option.label}</strong>
                            <small>{option.sub}</small>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <fieldset className="choice-fieldset">
                    <legend>What would make this worth it?</legend>
                    <div className="pill-row pill-row-goals">
                      {GOALS.map((goal) => {
                        const selected = profile.goal === goal.id;
                        return (
                          <button
                            key={goal.id}
                            type="button"
                            className={`goal-option ${selected ? "is-selected" : ""}`}
                            aria-pressed={selected}
                            onClick={() => setField("goal", goal.id)}
                          >
                            <span aria-hidden="true">{goal.emoji}</span>
                            {goal.label}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  {errors.save && <p className="form-error" role="alert">{errors.save}</p>}
                </div>
              )}
            </div>

            <div className="wizard-actions">
              <button type="button" className="btn btn-ghost" onClick={goBack} disabled={step === 0}>
                <span aria-hidden="true">←</span> Back
              </button>
              <div className="wizard-actions-right">
                {step === 0 && (
                  <button type="button" className="text-button" onClick={applyDemoProfile} disabled={!hydrated}>
                    Try a demo profile
                  </button>
                )}
                <button type="button" className="btn btn-primary" onClick={goNext}>
                  {step === 2 ? "Show my matches" : "Next question"}
                  <Icon name={step === 2 ? "sparkle" : "arrowRight"} size={17} />
                </button>
              </div>
            </div>
          </section>

          <aside className="profile-aside" aria-label="Your starter pack preview">
            <div className="aside-card">
              <div className="aside-card-head">
                <span className="sticker sticker-lime">live preview</span>
                <Icon name="sparkle" size={18} />
              </div>
              <h2>Your starter pack</h2>
              <p className="aside-lead">{encouragement(profile, step)}</p>

              <dl className="summary-list">
                <div>
                  <dt>Language</dt>
                  <dd>{summary.languageLabel || <span className="muted">Pick one →</span>}</dd>
                </div>
                <div>
                  <dt>Into</dt>
                  <dd>
                    {summary.interestLabels.length > 0 ? (
                      <span className="summary-tags">
                        {summary.interestLabels.map((label) => (
                          <span className="mini-tag" key={label}>{label}</span>
                        ))}
                      </span>
                    ) : (
                      <span className="muted">Pick a few →</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt>Level</dt>
                  <dd>{summary.levelLabel}</dd>
                </div>
                <div>
                  <dt>Time</dt>
                  <dd>{summary.timeLabel} / week</dd>
                </div>
                <div>
                  <dt>Goal</dt>
                  <dd>{summary.goalLabel}</dd>
                </div>
              </dl>
            </div>

            <div className="aside-mini-card aside-mini-dark">
              <Icon name="shield" size={20} />
              <div>
                <strong>Your answers are yours.</strong>
                <p>Stored in this browser only. No tracking, no account required.</p>
              </div>
            </div>

            <div className="aside-mini-card">
              <Icon name="info" size={20} />
              <div>
                <strong>How the score works</strong>
                <p>
                  Every match is scored on language, interests, beginner entry points, your weekly
                  time, your goal, project health, and clarity. No mystery AI.
                </p>
                <a href="/how-it-works#score" className="text-link">
                  Peek at the formula <Icon name="arrowRight" size={14} />
                </a>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
