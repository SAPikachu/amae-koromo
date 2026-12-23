import { GameMode } from "../data/types";
import dayjs from "dayjs";

const domain =
  sessionStorage.getItem("overrideDomain") || localStorage.getItem("overrideDomain") || window.location.hostname;

export const CONFIGURATIONS = {
  DEFAULT: {
    apiSuffix: import.meta.env.DEV ? "api-test/v2/pl4/" : "api/v2/pl4/",
    features: {
      ranking: [GameMode.王座, GameMode.玉, GameMode.玉东] as GameMode[] | false,
      statistics: true,
      estimatedStableLevel: true,
      contestTools: false,
      statisticsSubPages: {
        rankBySeat: true,
        dataByRank: [
          GameMode.天,
          GameMode.王座,
          GameMode.玉,
          GameMode.金,
          GameMode.天东,
          GameMode.王东,
          GameMode.玉东,
          GameMode.金东,
        ] as GameMode[] | false,
        fanStats: true,
        numPlayerStats: true,
        defaultMode: GameMode.王座,
      },
      aiReview: true,
    },
    table: {
      showGameMode: true,
    },
    availableModes: [
      GameMode.天,
      GameMode.王座,
      GameMode.玉,
      GameMode.金,
      GameMode.天东,
      GameMode.王东,
      GameMode.玉东,
      GameMode.金东,
    ],
    modePreference: [
      GameMode.天,
      GameMode.王座,
      GameMode.玉,
      GameMode.金,
      GameMode.天东,
      GameMode.王东,
      GameMode.玉东,
      GameMode.金东,
    ],
    dateMin: dayjs("2019-08-23", "YYYY-MM-DD"),
    siteTitle: "雀魂牌谱屋",
    canonicalDomain: "amae-koromo.sapk.ch",
    showTopNotice: true,
    mirrorUrl: "https://saki.sapk.ch/",
    rootClassName: "koromo",
    rankColors: ["#28a745", "#17a2b8", "#6c757d", "#dc3545"],
    maskedGameLink: true,
  },
  ikeda: {
    apiSuffix: "api/v2/pl3/",
    features: {
      ranking: [GameMode.三王座, GameMode.三玉, GameMode.三金, GameMode.三王东, GameMode.三玉东, GameMode.三金东],
      statistics: true,
      estimatedStableLevel: true,
      contestTools: false,
      statisticsSubPages: {
        rankBySeat: true,
        dataByRank: [
          GameMode.三天,
          GameMode.三王座,
          GameMode.三玉,
          GameMode.三金,
          GameMode.三天东,
          GameMode.三王东,
          GameMode.三玉东,
          GameMode.三金东,
        ],
        fanStats: true,
        numPlayerStats: true,
        defaultMode: GameMode.三王座,
      },
      aiReview: true,
    },
    availableModes: [
      GameMode.三天,
      GameMode.三王座,
      GameMode.三玉,
      GameMode.三金,
      GameMode.三天东,
      GameMode.三王东,
      GameMode.三玉东,
      GameMode.三金东,
    ],
    modePreference: [
      GameMode.三天,
      GameMode.三王座,
      GameMode.三玉,
      GameMode.三天东,
      GameMode.三王东,
      GameMode.三玉东,
      GameMode.三金,
      GameMode.三金东,
    ],
    dateMin: dayjs("2019-11-29", "YYYY-MM-DD"),
    siteTitle: "雀魂牌谱屋·三麻",
    canonicalDomain: "ikeda.sapk.ch",
    mirrorUrl: "https://momoko.sapk.ch/",
    rankColors: ["#28a745", "#6c757d", "#dc3545"],
    rootClassName: "yuuki",
  },
  contest: {
    apiSuffix: (s: string) => `api/contest/${s}/`,
    features: {
      ranking: false as const,
      rankingGroups: null,
      statistics: true,
      estimatedStableLevel: false,
      contestTools: true,
      statisticsSubPages: {
        rankBySeat: true,
        dataByRank: false as const,
        fanStats: true,
        numPlayerStats: false,
        defaultMode: GameMode.王座,
      },
      aiReview: false,
    },
    table: {
      showGameMode: true,
    },
    availableModes: [],
    canonicalDomain: domain,
    showTopNotice: false,
    maskedGameLink: false,
  },
};

type Configuration = typeof CONFIGURATIONS.DEFAULT;

function mergeDeep<T extends { [key: string]: any }>(...objects: Partial<T>[]): T {
  const isObject = <T>(obj: T) => obj && typeof obj === "object" && (obj as any).constructor === Object;

  return objects.reduce((prev: T, obj: Partial<T>) => {
    Object.keys(obj).forEach((key: keyof T) => {
      const pVal = prev[key];
      const oVal = obj[key];

      if (Array.isArray(pVal) && Array.isArray(oVal)) {
        prev[key] = oVal as any;
      } else if (isObject(pVal) && isObject(oVal)) {
        prev[key] = mergeDeep(pVal, oVal as any);
      } else {
        prev[key] = oVal as any;
      }
    });

    return prev;
  }, {} as T) as T;
}

const ConfBase: Partial<Configuration> = (() => {
  if (/^(ikeda|momoko)\./i.test(domain)) {
    return CONFIGURATIONS.ikeda;
  }
  const m = /^([^.]+)\.contest\./i.exec(domain);
  if (m) {
    return { ...CONFIGURATIONS.contest, apiSuffix: CONFIGURATIONS.contest.apiSuffix(m[1]) };
  }
  return CONFIGURATIONS.DEFAULT;
})();

const Conf = mergeDeep<Configuration>(CONFIGURATIONS.DEFAULT, ConfBase);

document.documentElement.className += " " + Conf.rootClassName;

export function canTrackUser() {
  return window.location.host === Conf.canonicalDomain;
}

export default Conf;
