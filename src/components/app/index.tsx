import { BrowserRouter as Router } from "react-router";

import { Container } from "../layout";
import { AppHeader } from "./appHeader";
import { MaintenanceHandler } from "./maintenance";
import Navbar from "./navbar";
import CanonicalLink from "../misc/canonicalLink";
import Tracker from "../misc/tracker";
import Conf from "../../utils/conf";
import { useTranslation } from "react-i18next";

import RootThemeProvider from "./theme";
import CssBaseline from "@mui/material/CssBaseline";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { zhCN, enUS, jaJP, koKR } from "@mui/x-date-pickers/locales";
import { SnackbarProvider } from "notistack";
import { RegisterSnackbarProvider } from "../../utils/notify";
import { PropsWithChildren } from "react";
import StarPlayerProvider from "../playerDetails/star/starPlayerProvider";
import { Routes } from "./routes";
import GameLinkActionsProvider from "../gameRecords/gameLinkActions";

const pickerLocales = { en: enUS, ja: jaJP, ko: koKR, "zh-hans": zhCN };

function DateLocalization({ children }: PropsWithChildren) {
  const { i18n } = useTranslation();
  const locale = pickerLocales[i18n.language as keyof typeof pickerLocales] || zhCN;
  return (
    <LocalizationProvider
      localeText={locale.components.MuiLocalizationProvider.defaultProps.localeText}
      dateAdapter={AdapterDayjs}
      dateFormats={{
        month: "MM",
        monthShort: "MM",
        shortDate: "MM-DD",
        fullDate: "YYYY-MM-DD",
        keyboardDate: "YYYY-MM-DD",
        fullTime24h: "HH:mm",
      }}
    >
      {children}
    </LocalizationProvider>
  );
}

const Providers = ({ children }: PropsWithChildren) => (
  <RootThemeProvider>
    <SnackbarProvider maxSnack={3}>
      <DateLocalization>
        <StarPlayerProvider>{children}</StarPlayerProvider>
      </DateLocalization>
    </SnackbarProvider>
  </RootThemeProvider>
);

function App() {
  const { i18n } = useTranslation();
  return (
    <Providers>
      <RegisterSnackbarProvider />
      <CssBaseline />
      <div className={"lang-" + i18n.language}>
        <Router>
          <CanonicalLink />
          <Tracker />
          <Navbar />
          <MaintenanceHandler>
            <>
              {Conf.showTopNotice ? <AppHeader /> : <></>}
              <Container>
                <GameLinkActionsProvider>
                  <Routes />
                </GameLinkActionsProvider>
              </Container>
            </>
          </MaintenanceHandler>
        </Router>
      </div>
    </Providers>
  );
}
export default App;
