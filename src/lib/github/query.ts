export const CREATED_AT_QUERY = /* GraphQL */ `
  query ($login: String!) {
    user(login: $login) {
      createdAt
    }
  }
`;

const REPO_REF = /* GraphQL */ `
  repository {
    nameWithOwner
    isPrivate
  }
`;

export const WINDOW_QUERY = /* GraphQL */ `
  query ($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        totalIssueContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
              color
            }
          }
        }
        commitContributionsByRepository(maxRepositories: 100) {
          contributions {
            totalCount
          }
          repository {
            nameWithOwner
            url
            isPrivate
            primaryLanguage {
              name
              color
            }
          }
        }
        pullRequestContributionsByRepository(maxRepositories: 100) { ${REPO_REF} }
        pullRequestReviewContributionsByRepository(maxRepositories: 100) { ${REPO_REF} }
        issueContributionsByRepository(maxRepositories: 100) { ${REPO_REF} }
      }
    }
  }
`;

type RepoRef = { repository: { nameWithOwner: string; isPrivate: boolean } | null };

export type RawWindow = {
  user: {
    contributionsCollection: {
      totalCommitContributions: number;
      totalPullRequestContributions: number;
      totalPullRequestReviewContributions: number;
      totalIssueContributions: number;
      restrictedContributionsCount: number;
      contributionCalendar: {
        totalContributions: number;
        weeks: {
          contributionDays: {
            date: string;
            contributionCount: number;
            contributionLevel: string;
            color: string;
          }[];
        }[];
      };
      commitContributionsByRepository: {
        contributions: { totalCount: number };
        repository: {
          nameWithOwner: string;
          url: string;
          isPrivate: boolean;
          primaryLanguage: { name: string; color: string | null } | null;
        } | null;
      }[];
      pullRequestContributionsByRepository: RepoRef[];
      pullRequestReviewContributionsByRepository: RepoRef[];
      issueContributionsByRepository: RepoRef[];
    };
  } | null;
};

export type RawCreatedAt = { user: { createdAt: string } | null };
