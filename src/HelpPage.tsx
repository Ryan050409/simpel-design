import { useState } from "react";
import { translations, type Language } from "./translations.ts";
import {
  CircleHelp,
  Search,
  Shield,
  CalendarDays,
  ChartNoAxesColumn,
  UserRound,
  Database,
  Wrench,
  ChevronDown,
  ArrowRight,
  Users,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

import { Link } from "react-router-dom";

type FAQ = {
  question: string;
  answer: string;
  adminOnly?: boolean;
};

type FAQCategory = {
  title: string;
  icon: LucideIcon;
  questions: FAQ[];
};

type HelpPageProps = {
  isAdmin: boolean;
  language: Language;
};

function getFaqCategories(language: Language): FAQCategory[] {
  const t = translations[language];

  return [
    {
      title: t.faqTeamsTitle,
      icon: Shield,
      questions: [
        {
          question: t.faqTeamSelectionQuestion,
          answer: t.faqTeamSelectionAnswer,
        },
        {
          question: t.faqFavoriteClubQuestion,
          answer: t.faqFavoriteClubAnswer,
        },
        { question: t.faqClubHistoryQuestion, answer: t.faqClubHistoryAnswer },
        { question: t.faqHallOfFameQuestion, answer: t.faqHallOfFameAnswer },
        {
          question: t.faqClubTrophiesQuestion,
          answer: t.faqClubTrophiesAnswer,
        },
        {
          question: t.faqFilterPlayersQuestion,
          answer: t.faqFilterPlayersAnswer,
        },
        {
          question: t.faqComparePlayersQuestion,
          answer: t.faqComparePlayersAnswer,
        },
        { question: t.faqStadiumQuestion, answer: t.faqStadiumAnswer },
        {
          question: t.faqAddPlayerQuestion,
          answer: t.faqAddPlayerAnswer,
          adminOnly: true,
        },
        {
          question: t.faqEditPlayerQuestion,
          answer: t.faqEditPlayerAnswer,
          adminOnly: true,
        },
        {
          question: t.faqDeletePlayerQuestion,
          answer: t.faqDeletePlayerAnswer,
          adminOnly: true,
        },
        {
          question: t.faqAddTeamQuestion,
          answer: t.faqAddTeamAnswer,
          adminOnly: true,
        },
        {
          question: t.faqDeleteTeamQuestion,
          answer: t.faqDeleteTeamAnswer,
          adminOnly: true,
        },
        {
          question: t.faqTypeTeamNameQuestion,
          answer: t.faqTypeTeamNameAnswer,
          adminOnly: true,
        },
      ],
    },
    {
      title: t.faqMatchesTitle,
      icon: CalendarDays,
      questions: [
        { question: t.faqMatchFiltersQuestion, answer: t.faqMatchFiltersAnswer },
        { question: t.faqPlayedMatchesQuestion, answer: t.faqPlayedMatchesAnswer },
        { question: t.faqUpcomingMatchesQuestion, answer: t.faqUpcomingMatchesAnswer },
        { question: t.faqMissingLineupsQuestion, answer: t.faqMissingLineupsAnswer },
        { question: t.faqViewLineupsQuestion, answer: t.faqViewLineupsAnswer },
        { question: t.faqMatchCenterQuestion, answer: t.faqMatchCenterAnswer },
        {
          question: t.faqAddMatchQuestion,
          answer: t.faqAddMatchAnswer,
          adminOnly: true,
        },
        {
          question: t.faqEditMatchQuestion,
          answer: t.faqEditMatchAnswer,
          adminOnly: true,
        },
        {
          question: t.faqDeleteMatchQuestion,
          answer: t.faqDeleteMatchAnswer,
          adminOnly: true,
        },
        { question: t.faqMatchScoreQuestion, answer: t.faqMatchScoreAnswer },
        { question: t.faqNoMatchQuestion, answer: t.faqNoMatchAnswer },
      ],
    },
    {
      title: t.faqStatsTitle,
      icon: ChartNoAxesColumn,
      questions: [
        { question: t.faqGoalkeeperRankingQuestion, answer: t.faqGoalkeeperRankingAnswer },
        { question: t.faqClubStatisticsQuestion, answer: t.faqClubStatisticsAnswer },
        { question: t.faqLeaguePointsQuestion, answer: t.faqLeaguePointsAnswer },
        { question: t.faqRankingFiltersQuestion, answer: t.faqRankingFiltersAnswer },
        { question: t.faqPlayerRankingQuestion, answer: t.faqPlayerRankingAnswer },
        { question: t.faqStatsQuestion, answer: t.faqStatsAnswer },
        { question: t.faqPlayerStatsQuestion, answer: t.faqPlayerStatsAnswer },
        {
          question: t.faqGoalsAssistsQuestion,
          answer: t.faqGoalsAssistsAnswer,
        },
        { question: t.faqNoStatsQuestion, answer: t.faqNoStatsAnswer },
        { question: t.faqFindPlayerQuestion, answer: t.faqFindPlayerAnswer },
      ],
    },
    {
      title: t.faqAccountTitle,
      icon: UserRound,
      questions: [
        {
          question: t.faqAdminQuestion,
          answer: t.faqAdminAnswer,
          adminOnly: true,
        },
        {
          question: t.faqPermissionsQuestion,
          answer: t.faqPermissionsAnswer,
          adminOnly: true,
        },
        { question: t.faqLogoutQuestion, answer: t.faqLogoutAnswer },
        {
          question: t.faqMissingAdminOptionsQuestion,
          answer: t.faqMissingAdminOptionsAnswer,
          adminOnly: true,
        },
        {
          question: t.faqDemoSecurityQuestion,
          answer: t.faqDemoSecurityAnswer,
        },
        { question: t.faqRolesQuestion, answer: t.faqRolesAnswer },
      ],
    },
    {
      title: t.faqDataTitle,
      icon: Database,
      questions: [
        { question: t.faqStorageQuestion, answer: t.faqStorageAnswer },
        {
          question: t.faqBackupQuestion,
          answer: t.faqBackupAnswer,
          adminOnly: true,
        },
        { question: t.faqDataMissingQuestion, answer: t.faqDataMissingAnswer },
        { question: t.faqDataOnlineQuestion, answer: t.faqDataOnlineAnswer },
        { question: t.faqLocalDataQuestion, answer: t.faqLocalDataAnswer },
        {
          question: t.faqExportQuestion,
          answer: t.faqExportAnswer,
          adminOnly: true,
        },
        { question: t.faqLanguageQuestion, answer: t.faqLanguageAnswer },
      ],
    },
    {
      title: t.faqTroubleshootingTitle,
      icon: Wrench,
      questions: [
        {
          question: t.faqSearchNoResultsQuestion,
          answer: t.faqSearchNoResultsAnswer,
        },
        { question: t.faqButtonIssueQuestion, answer: t.faqButtonIssueAnswer },
        { question: t.faqMobileQuestion, answer: t.faqMobileAnswer },
        { question: t.faqThemeQuestion, answer: t.faqThemeAnswer },
        { question: t.faqMoreHelpQuestion, answer: t.faqMoreHelpAnswer },
        { question: t.faqRefreshQuestion, answer: t.faqRefreshAnswer },
      ],
    },
  ];
}

export default function HelpPage({ isAdmin, language }: HelpPageProps) {
  const [openCategory, setOpenCategory] = useState<string | null>(null);
  const [openQuestion, setOpenQuestion] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const t = translations[language];
  const allCategories = getFaqCategories(language);

  const faqCategories = allCategories.map((category) => ({
    ...category,
    questions: category.questions.filter((faq) => !faq.adminOnly),
  }));

  if (isAdmin) {
    faqCategories.push({
      title: t.helpAdminGuide,
      icon: ShieldCheck,
      questions: allCategories.flatMap((category) =>
        category.questions.filter((faq) => faq.adminOnly),
      ),
    });
  }
  const quickGuides = [
    {
      title: t.helpGuideClub,
      description: t.helpGuideClubDescription,
      icon: Shield,
      path: "/mijn-club",
    },
    {
      title: t.helpGuideMatches,
      description: t.helpGuideMatchesDescription,
      icon: CalendarDays,
      path: "/competitie/wedstrijden",
    },
    {
      title: t.helpGuideCompare,
      description: t.helpGuideCompareDescription,
      icon: Users,
      path: "/spelers-vergelijken",
    },
  ];

  const popularQuestions = [
    t.faqTeamSelectionQuestion,
    t.faqNoStatsQuestion,
    t.faqLanguageQuestion,
    t.faqThemeQuestion,
  ];
  const search = searchTerm
    .toLocaleLowerCase(language === "nl" ? "nl" : "en")
    .trim();

  const filteredCategories = faqCategories
    .map((category) => ({
      ...category,
      questions: category.questions.filter((faq) => {
        if (faq.adminOnly && !isAdmin) {
          return false;
        }

        return (
          faq.question.toLocaleLowerCase().includes(search) ||
          faq.answer.toLocaleLowerCase().includes(search)
        );
      }),
    }))
    .filter((category) => category.questions.length > 0);

  return (
    <main className="help-page">
      <header className="help-page-header">
        <div className="help-header-icon">
          <CircleHelp size={32} aria-hidden="true" />
        </div>

        <h1>{t.helpTitle}</h1>
        <p>{t.helpDescription}</p>

        <div className="help-search">
          <Search size={21} aria-hidden="true" />

          <input
            id="faq-search"
            type="search"
            aria-label={t.faqSearchLabel}
            value={searchTerm}
            onChange={(event) => {
              setSearchTerm(event.target.value);
              setOpenCategory(null);
              setOpenQuestion(null);
            }}
            placeholder={t.faqSearchPlaceholder}
          />
        </div>
      </header>
      {!searchTerm.trim() && (
        <>
          <section className="help-guides">
            <h2>{t.helpQuickStart}</h2>

            <div className="help-guides-grid">
              {quickGuides.map((guide) => {
                const Icon = guide.icon;

                return (
                  <Link
                    key={guide.path}
                    to={guide.path}
                    className="help-guide-card"
                  >
                    <span className="help-category-icon">
                      <Icon size={24} aria-hidden="true" />
                    </span>

                    <h3>{guide.title}</h3>
                    <p>{guide.description}</p>

                    <ArrowRight size={18} aria-hidden="true" />
                  </Link>
                );
              })}
            </div>
          </section>

          <section className="help-popular">
            <h2>{t.helpPopularQuestions}</h2>

            <div className="help-popular-list">
              {popularQuestions.map((question) => (
                <button
                  key={question}
                  type="button"
                  onClick={() => {
                    const category = filteredCategories.find((item) =>
                      item.questions.some((faq) => faq.question === question),
                    );

                    if (!category) return;

                    setOpenCategory(category.title);
                    setOpenQuestion(`${category.title}-${question}`);

                    document.getElementById("faq-title")?.scrollIntoView({
                      behavior: "smooth",
                      block: "start",
                    });
                  }}
                >
                  <CircleHelp size={18} aria-hidden="true" />
                  <span>{question}</span>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>
        </>
      )}
      <section className="faq-section" aria-labelledby="faq-title">
        <h2 id="faq-title">{t.faqPageHeading}</h2>
        <div className="help-category-grid">
          {filteredCategories.map((category) => {
            const Icon = category.icon;
            const isActive = openCategory === category.title;

            return (
              <button
                key={category.title}
                type="button"
                className={`help-category-card ${isActive ? "active" : ""}`}
                aria-pressed={isActive}
                onClick={() => {
                  setOpenCategory(isActive ? null : category.title);
                  setOpenQuestion(null);
                }}
              >
                <span className="help-category-icon">
                  <Icon size={24} aria-hidden="true" />
                </span>
                <span className="help-category-title">{category.title}</span>

                <span className="help-category-count">
                  {category.questions.length}
                </span>

                <ChevronDown
                  className="help-category-chevron"
                  size={18}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
        <div className="faq-list">
          {filteredCategories.length === 0 && (
            <p role="status">
              {t.noQuestionsFound}. {t.noQuestionsDescription}
            </p>
          )}

          {filteredCategories
            .filter(
              (category) =>
                searchTerm.trim() !== "" || openCategory === category.title,
            )
            .map((category) => {
              const isCategoryOpen =
                searchTerm.trim() !== "" || openCategory === category.title;

              const categoryId = `category-${category.title
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")}`;

              return (
                <div className="faq-item" key={category.title}>
                  <button
                    type="button"
                    className="faq-question"
                    aria-expanded={isCategoryOpen}
                    aria-controls={categoryId}
                    onClick={() =>
                      setOpenCategory(isCategoryOpen ? null : category.title)
                    }
                  >
                    <span>{category.title}</span>
                    <span className="faq-toggle-icon" aria-hidden="true">
                      {isCategoryOpen ? "−" : "+"}
                    </span>
                  </button>

                  <div
                    className="faq-category-content"
                    id={categoryId}
                    hidden={!isCategoryOpen}
                  >
                    {category.questions.map((faq) => {
                      const questionId = `${category.title}-${faq.question}`;
                      const isQuestionOpen = openQuestion === questionId;
                      const answerId = `answer-${questionId
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")}`;

                      return (
                        <div className="faq-item" key={faq.question}>
                          <button
                            type="button"
                            className="faq-question"
                            onClick={() =>
                              setOpenQuestion(
                                isQuestionOpen ? null : questionId,
                              )
                            }
                            aria-expanded={isQuestionOpen}
                            aria-controls={answerId}
                          >
                            <span>{faq.question}</span>
                            <span aria-hidden="true">
                              {isQuestionOpen ? "−" : "+"}
                            </span>
                          </button>

                          <div
                            className="faq-answer"
                            id={answerId}
                            hidden={!isQuestionOpen}
                          >
                            {faq.answer}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
        </div>
      </section>
      {!searchTerm.trim() && (
        <section className="help-data-section">
          <div className="help-data-header">
            <Database size={24} aria-hidden="true" />
            <h2>{t.faqDataTitle}</h2>
          </div>

          <div className="help-data-grid">
            {[
              {
                title: t.faqStorageQuestion,
                description: t.faqStorageAnswer,
              },
              {
                title: t.faqDataMissingQuestion,
                description: t.faqDataMissingAnswer,
              },
              {
                title: t.faqDataOnlineQuestion,
                description: t.faqDataOnlineAnswer,
              },
            ].map((item) => (
              <article key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
