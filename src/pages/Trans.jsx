import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Footer from "../components/Footer";
import useMainStore from "../stores/main-store";
import useUserStore from "../stores/user-store";
import { getTransApi } from "../apis/trans-api";
import { NumericFormat } from "react-number-format";
import TransDetail from "./TransDetail";
import {
  CameraIcon,
  DoubleBackIcon,
  DoubleForwardIcon,
  GearIcon,
  NextIcon,
  NoTrans,
  PrevIcon,
  SearchIcon,
  SettingIcon,
  SortNewIcon,
  SortOldIcon,
  ToTopIcon,
} from "../icons/menuIcon";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import AnimatedSection from "../components/AnimatedSection";

function formatDateTime(date, lang = "en") {
  const d = new Date(date);
  const day = d.getDate();
  const month = d.toLocaleString(lang, { month: "short" });
  const year = d.getFullYear().toString().slice(-2);
  const hour = String(d.getHours()).padStart(2, "0");
  const minute = String(d.getMinutes()).padStart(2, "0");
  return `${day}-${month}-${year} | ${hour}:${minute}`;
}

function formatDateForInput(value) {
  if (!value) return "";
  const d = new Date(value);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getMonthRange(year, month) {
  const y = Number(year);
  const m = Number(month);
  if (!Number.isFinite(y) || !Number.isFinite(m)) return null;
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 0);
  return {
    from: formatDateForInput(start),
    to: formatDateForInput(end),
  };
}

function getCurrentMonthDefaults() {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), 1);
  const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return {
    year: String(today.getFullYear()),
    month: String(today.getMonth() + 1),
    from: formatDateForInput(start),
    to: formatDateForInput(end),
  };
}

function isFullMonthRange(fromDate, toDate) {
  if (!fromDate || !toDate) return false;
  const start = new Date(fromDate);
  const end = new Date(toDate);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()))
    return false;
  if (start.getFullYear() !== end.getFullYear()) return false;
  if (start.getMonth() !== end.getMonth()) return false;
  if (start.getDate() !== 1) return false;
  const lastDay = new Date(
    start.getFullYear(),
    start.getMonth() + 1,
    0,
  ).getDate();
  return end.getDate() === lastDay;
}

function parseQueryNumberList(values) {
  const raw = Array.isArray(values) ? values : [values];
  return raw
    .flatMap((value) => String(value).split(","))
    .map((value) => Number(value.trim()))
    .filter((value) => Number.isFinite(value));
}

function Trans() {
  const { t, i18n } = useTranslation();
  const setCurMenu = useMainStore((state) => state.setCurMenu);
  const [trans, setTrans] = useState([]);
  const [transRaw, setTransRaw] = useState([]);
  const token = useUserStore((state) => state.token);
  const user = useUserStore((state) => state.user);
  const [selectedTran, setSelectedTran] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [debouncedSearchText, setDebouncedSearchText] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [yearInput, setYearInput] = useState("");
  const [monthInput, setMonthInput] = useState("");
  const [sort, setSort] = useState("new");
  const [typeList, setTypeList] = useState([]);
  const [paidUsers, setPaidUsers] = useState([]);
  const [selectedTypeIds, setSelectedTypeIds] = useState([]);
  const [selectedPaidUserIds, setSelectedPaidUserIds] = useState([]);
  const [initialQueryApplied, setInitialQueryApplied] = useState(false);
  const [showToTop, setShowToTop] = useState(false);
  const [showCustomDate, setShowCustomDate] = useState(false);
  const lastRequestKeyRef = useRef(null);
  const initialLoadReadyRef = useRef(false);
  const typeListScrollRef = useRef(null);
  const typeListContentRef = useRef(null);
  const [typeScrollState, setTypeScrollState] = useState({
    canScrollLeft: false,
    canScrollRight: false,
  });
  const setIsLoad = useMainStore((state) => state.setIsLoad);
  const isLoad = useMainStore((state) => state.isLoad);
  const setUser = useUserStore((state) => state.setUser);
  const setToken = useUserStore((state) => state.setToken);
  const location = useLocation();
  const navigate = useNavigate();
  const currentMonthDefaults = getCurrentMonthDefaults();
  const currentYear = new Date().getFullYear();
  const monthOptions = Array.from({ length: 12 }, (_, idx) => ({
    value: String(idx + 1),
    label: new Date(0, idx).toLocaleString("en-US", { month: "long" }),
  }));
  const years = Array.from({ length: 11 }, (_, i) => 2022 + i);
  const hasTrans = Array.isArray(trans) && trans.length > 0;

  const buildRequestBody = useCallback(
    (override = {}) => ({
      yearInput: yearInput || currentYear,
      fromDate: fromDate || "",
      toDate: toDate || "",
      expenseTypeIds: selectedTypeIds,
      paidUserIds: selectedPaidUserIds,
      sort,
      searchText: debouncedSearchText,
      ...override,
    }),
    [
      yearInput,
      currentYear,
      fromDate,
      toDate,
      selectedTypeIds,
      selectedPaidUserIds,
      sort,
      debouncedSearchText,
    ],
  );

  const fetchTrans = useCallback(
    async (body = {}) => {
      setIsLoad(true);
      try {
        const result = await getTransApi(token, body);
        console.log(result);
        const loadedTrans = result.data.trans || [];
        setTransRaw(loadedTrans);

        const types = [
          ...new Map(
            loadedTrans.map((el) => [
              el.expenseTypeId,
              {
                expenseTypeId: el.expenseTypeId,
                expenseName: el.expenseType?.expenseName,
              },
            ]),
          ).values(),
        ];

        const users = [
          ...new Map(
            loadedTrans.map((el) => [
              el.paidUserId,
              {
                paidUserId: el.paidUserId,
                userName: el.paidUser?.userName,
              },
            ]),
          ).values(),
        ];

        users.sort((a, b) => {
          if (a.paidUserId === user.userId) return -1;
          if (b.paidUserId === user.userId) return 1;
          return 0;
        });

        setTypeList(types);
        setPaidUsers(users);
      } catch (err) {
        console.log(err?.response?.data?.msg || err.message);
        if (err?.response?.data?.msg || err.message === "invalid signature") {
          setUser(null);
          setToken("");
          navigate(0);
        }
      } finally {
        setIsLoad(false);
      }
    },
    [token, setIsLoad, user.userId, setUser, setToken, navigate],
  );

  const resetFilterSelections = useCallback(() => {
    setSelectedTypeIds([]);
    setSelectedPaidUserIds([]);
    setTypeList([]);
    setPaidUsers([]);
    lastRequestKeyRef.current = null;
  }, []);

  const applyDefaultFilterState = useCallback(() => {
    const defaults = getCurrentMonthDefaults();
    setFromDate(defaults.from);
    setToDate(defaults.to);
    setYearInput(defaults.year);
    setMonthInput(defaults.month);
    setSort("new");
    setSearchText("");
    setDebouncedSearchText("");
    resetFilterSelections();
  }, [resetFilterSelections]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlFromDate = params.get("fromDate");
    const urlToDate = params.get("toDate");
    const urlExpenseTypeIds = parseQueryNumberList([
      ...params.getAll("expenseTypeID"),
      ...params.getAll("expenseTypeId"),
    ]);
    const urlPaidUserIds = parseQueryNumberList([
      ...params.getAll("paidUserId"),
      ...params.getAll("paiduserid"),
    ]);
    const urlSort = params.get("sort");
    const urlSearch = params.get("search") || params.get("searchText") || "";
    const hasUrlFilters = Boolean(
      urlSearch ||
      urlFromDate ||
      urlToDate ||
      urlExpenseTypeIds.length ||
      urlPaidUserIds.length ||
      urlSort === "old",
    );

    if (hasUrlFilters) {
      if (urlFromDate || urlToDate) {
        setFromDate(urlFromDate || currentMonthDefaults.from);
        setToDate(urlToDate || currentMonthDefaults.to);

        if (
          urlFromDate &&
          urlToDate &&
          isFullMonthRange(urlFromDate, urlToDate)
        ) {
          const start = new Date(urlFromDate);
          setYearInput(String(start.getFullYear()));
          setMonthInput(String(start.getMonth() + 1));
        } else {
          setYearInput("");
          setMonthInput("");
        }
      } else {
        setFromDate(currentMonthDefaults.from);
        setToDate(currentMonthDefaults.to);
        setYearInput(currentMonthDefaults.year);
        setMonthInput(currentMonthDefaults.month);
      }
    } else {
      setFromDate(currentMonthDefaults.from);
      setToDate(currentMonthDefaults.to);
      setYearInput(currentMonthDefaults.year);
      setMonthInput(currentMonthDefaults.month);
    }

    setSort(urlSort === "old" ? "old" : "new");
    setSearchText(urlSearch);
    setDebouncedSearchText(urlSearch.trim());
    setSelectedTypeIds(urlExpenseTypeIds);
    setSelectedPaidUserIds(urlPaidUserIds);

    initialLoadReadyRef.current = true;
    setInitialQueryApplied(true);
  }, [
    location.search,
    currentMonthDefaults.from,
    currentMonthDefaults.month,
    currentMonthDefaults.to,
    currentMonthDefaults.year,
  ]);

  useEffect(() => {
    if (!initialQueryApplied || !token || !initialLoadReadyRef.current) return;

    const requestKey = JSON.stringify({
      yearInput: yearInput || currentYear,
      fromDate: fromDate || "",
      toDate: toDate || "",
      expenseTypeIds: selectedTypeIds,
      paidUserIds: selectedPaidUserIds,
      sort,
    });

    if (lastRequestKeyRef.current === requestKey) return;
    lastRequestKeyRef.current = requestKey;

    fetchTrans(buildRequestBody());
  }, [
    initialQueryApplied,
    token,
    yearInput,
    fromDate,
    toDate,
    selectedTypeIds,
    selectedPaidUserIds,
    sort,
    currentYear,
    fetchTrans,
    buildRequestBody,
  ]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchText(searchText.trim());
    }, 1000);
    return () => clearTimeout(handler);
  }, [searchText]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const hasUrlFilters = Boolean(
      params.get("search") ||
      params.get("searchText") ||
      params.get("fromDate") ||
      params.get("toDate") ||
      params.getAll("expenseTypeID").length ||
      params.getAll("expenseTypeId").length ||
      params.getAll("paidUserId").length ||
      params.getAll("paiduserid").length ||
      params.get("sort") === "old",
    );

    if (
      !hasUrlFilters &&
      !searchText &&
      !fromDate &&
      !toDate &&
      !yearInput &&
      !monthInput &&
      !selectedTypeIds.length &&
      !selectedPaidUserIds.length
    ) {
      applyDefaultFilterState();
    }
  }, [
    location.search,
    searchText,
    fromDate,
    toDate,
    yearInput,
    monthInput,
    selectedTypeIds.length,
    selectedPaidUserIds.length,
    applyDefaultFilterState,
  ]);

  useEffect(() => {
    if (typeList.length && selectedTypeIds.length === typeList.length) {
      setSelectedTypeIds([]);
    }
  }, [typeList, selectedTypeIds.length]);

  useEffect(() => {
    setCurMenu("trans");
    setSelectedTran(null);
  }, [setCurMenu]);

  useEffect(() => {
    const handleScroll = () => {
      setShowToTop(window.scrollY > 30);
    };
    window.addEventListener("scroll", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const hdlSelectedTran = (e, el) => {
    setSelectedTran(el);
  };

  const hdlToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const toggleType = (typeId) => {
    setSelectedTypeIds((prev) => {
      if (prev.includes(typeId)) {
        return prev.filter((id) => id !== typeId);
      }
      const next = [...prev, typeId];
      return next.length === typeList.length ? [] : next;
    });
  };

  const togglePaidUser = (paidUserId) => {
    setSelectedPaidUserIds((prev) => {
      if (prev.includes(paidUserId)) {
        return [];
      }
      return [paidUserId];
    });
  };

  const updateTypeScrollState = useCallback(() => {
    const el = typeListScrollRef.current;
    if (!el) return;

    const threshold = 1;
    const { scrollLeft, scrollWidth, clientWidth } = el;

    setTypeScrollState({
      canScrollLeft: scrollLeft > threshold,
      canScrollRight: scrollLeft + clientWidth < scrollWidth - threshold,
    });
  }, []);

  useEffect(() => {
    const el = typeListScrollRef.current;
    if (el) {
      el.scrollLeft = 0;
    }
    updateTypeScrollState();

    const raf = requestAnimationFrame(updateTypeScrollState);
    return () => cancelAnimationFrame(raf);
  }, [typeList, updateTypeScrollState]);

  useEffect(() => {
    const scrollEl = typeListScrollRef.current;
    const contentEl = typeListContentRef.current;
    if (!scrollEl || !contentEl) return;

    const observer = new ResizeObserver(updateTypeScrollState);
    observer.observe(scrollEl);
    observer.observe(contentEl);

    return () => observer.disconnect();
  }, [typeList, updateTypeScrollState]);

  const handleYearChange = (e) => {
    const nextYear = e.target.value;
    const nextMonth = monthInput || currentMonthDefaults.month;
    const range = getMonthRange(nextYear, nextMonth);
    if (range) {
      resetFilterSelections();
      setYearInput(nextYear);
      setMonthInput(nextMonth);
      setFromDate(range.from);
      setToDate(range.to);
    }
  };

  const handleMonthChange = (e) => {
    const nextMonth = e.target.value;
    const nextYear = yearInput || currentMonthDefaults.year;
    const range = getMonthRange(nextYear, nextMonth);
    if (range) {
      resetFilterSelections();
      setMonthInput(nextMonth);
      setYearInput(nextYear);
      setFromDate(range.from);
      setToDate(range.to);
    }
  };

  const changeMonthBy = (offset) => {
    const sourceYear = Number(yearInput || currentMonthDefaults.year);
    const sourceMonth = Number(monthInput || currentMonthDefaults.month);
    const sourceDate = new Date(sourceYear, sourceMonth - 1, 1);
    sourceDate.setMonth(sourceDate.getMonth() + offset);
    const nextYear = String(sourceDate.getFullYear());
    const nextMonth = String(sourceDate.getMonth() + 1);
    const range = getMonthRange(nextYear, nextMonth);
    if (range) {
      resetFilterSelections();
      setYearInput(nextYear);
      setMonthInput(nextMonth);
      setFromDate(range.from);
      setToDate(range.to);
    }
  };

  const handleFromDateChange = (e) => {
    const value = e.target.value;
    const defaults = getCurrentMonthDefaults();
    const nextFrom = value || defaults.from;
    const currentTo = toDate || defaults.to;
    const nextTo = currentTo;

    if (!value && new Date(nextFrom) > new Date(currentTo)) {
      setFromDate(currentTo);
    } else {
      setFromDate(nextFrom);
    }

    if (isFullMonthRange(nextFrom, nextTo)) {
      const start = new Date(nextFrom);
      setYearInput(String(start.getFullYear()));
      setMonthInput(String(start.getMonth() + 1));
    } else {
      setYearInput("");
      setMonthInput("");
    }
  };

  const handleToDateChange = (e) => {
    const value = e.target.value;
    const defaults = getCurrentMonthDefaults();
    const nextTo = value || defaults.to;
    const currentFrom = fromDate || defaults.from;
    const nextFrom = currentFrom;

    if (!value && new Date(nextTo) < new Date(currentFrom)) {
      setToDate(currentFrom);
    } else {
      setToDate(nextTo);
    }

    if (isFullMonthRange(nextFrom, nextTo)) {
      const start = new Date(nextFrom);
      setYearInput(String(start.getFullYear()));
      setMonthInput(String(start.getMonth() + 1));
    } else {
      setYearInput("");
      setMonthInput("");
    }
  };

  const handleSearchClear = () => {
    applyDefaultFilterState();
  };

  const filteredTrans = useMemo(() => {
    let items = Array.isArray(transRaw) ? [...transRaw] : [];

    if (fromDate) {
      items = items.filter(
        (el) => new Date(el.recordDate) >= new Date(fromDate),
      );
    }
    if (toDate) {
      const inclusiveToDate = new Date(toDate);
      inclusiveToDate.setDate(inclusiveToDate.getDate() + 1);
      items = items.filter((el) => new Date(el.recordDate) < inclusiveToDate);
    }

    if (debouncedSearchText) {
      const lower = debouncedSearchText.toLowerCase();
      items = items.filter((el) => {
        const tagsMatch = el.tagTrans?.some((tagTran) =>
          tagTran.tag?.tagTxt?.toLowerCase().includes(lower),
        );
        return (
          el.remark?.toLowerCase().includes(lower) ||
          el.expenseType?.expenseName?.toLowerCase().includes(lower) ||
          el.paidUser?.userName?.toLowerCase().includes(lower) ||
          el.totalAmt?.toString().includes(lower) ||
          tagsMatch
        );
      });
    }

    if (selectedTypeIds.length > 0) {
      items = items.filter((el) => selectedTypeIds.includes(el.expenseTypeId));
    }
    if (selectedPaidUserIds.length > 0) {
      items = items.filter((el) => selectedPaidUserIds.includes(el.paidUserId));
    }

    items.sort((a, b) => {
      const first = new Date(a.recordDate).getTime();
      const second = new Date(b.recordDate).getTime();
      return sort === "new" ? second - first : first - second;
    });
    return items;
  }, [
    transRaw,
    debouncedSearchText,
    fromDate,
    toDate,
    selectedTypeIds,
    selectedPaidUserIds,
    sort,
  ]);

  const transSummary = useMemo(() => {
    const count = Array.isArray(filteredTrans) ? filteredTrans.length : 0;
    const total = (Array.isArray(filteredTrans) ? filteredTrans : []).reduce(
      (s, el) => s + Number(el?.totalAmt || 0),
      0,
    );
    return { count, total };
  }, [filteredTrans]);

  useEffect(() => {
    setTrans(filteredTrans);
  }, [filteredTrans]);

  return (
    <div>
      {selectedTran ? (
        <TransDetail
          setSelectedTran={setSelectedTran}
          selectedTran={selectedTran}
          getTrans={() => fetchTrans(buildRequestBody())}
        />
      ) : (
        <>
          <div className="w-screen bg-app overflow-y-auto flex flex-col gap-2 items-center relative mb-[75px] mt-[50px]">
            <Header />
            <AnimatedSection
              className="w-10/11 flex items-center justify-between mt-3 gap-2"
              index={0}
            >
              <AnimatedSection
                index={1}
                className="h-[30px] flex-1 concave bg-surface flex justify-between items-center px-2"
              >
                <input
                  className="w-full focus:outline-none pl-1 h-[30px]"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder={t("searchField")}
                />
                {searchText ? (
                  <div
                    className="h-[20px] text-[11px] bg-accent text-text-reverse convex px-2 flex items-center justify-center cursor-pointer"
                    onClick={handleSearchClear}
                  >
                    {t("clear")}
                  </div>
                ) : (
                  <SearchIcon className="w-[20px] h-[20px] flex-none" />
                )}
              </AnimatedSection>
              {sort === "new" ? (
                <AnimatedSection index={3}>
                  <button
                    className="flex-none h-[30px] w-[80px] flex justify-center items-center convex gap-1"
                    onClick={() =>
                      setSort((prev) => (prev === "new" ? "old" : "new"))
                    }
                  >
                    <SortNewIcon className="w-[20px] h-[20px]" />
                    <p>{t("new")}</p>
                  </button>
                </AnimatedSection>
              ) : (
                <AnimatedSection index={2}>
                  <button
                    className="flex-none h-[30px] w-[80px] flex justify-center items-center convex  gap-1"
                    onClick={() =>
                      setSort((prev) => (prev === "new" ? "old" : "new"))
                    }
                  >
                    <SortOldIcon className="w-[20px] h-[20px]" />
                    <p>{t("old")}</p>
                  </button>
                </AnimatedSection>
              )}
            </AnimatedSection>
            {showCustomDate && (
              <AnimatedSection
                className="w-10/11 h-[40px] flex items-center justify-between gap-2"
                index={2}
              >
                <input
                  className="input-field w-4/10 concave px-2 h-[30px] bg-surface pl-4"
                  type="date"
                  value={fromDate}
                  name="fromDate"
                  onChange={handleFromDateChange}
                />
                <div>{t("to")}</div>
                <input
                  className="input-field w-4/10 concave px-2 h-[30px] bg-surface pl-4"
                  type="date"
                  value={toDate}
                  name="toDate"
                  onChange={handleToDateChange}
                />
              </AnimatedSection>
            )}

            <AnimatedSection
              className="w-10/11 h-[40px] flex items-center justify-between"
              index={1}
            >
              <div className="w-[60px] h-[30px] convex bg-surface rounded-lg px-2">
                <select
                  value={yearInput}
                  onChange={handleYearChange}
                  className="w-full h-full bg-transparent outline-none text-center appearance-none cursor-pointer"
                >
                  <option value="">--</option>
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 flex-1 px-2">
                <button
                  className="w-[35px] h-[35px] flex justify-center items-center bg-surface convex rounded-full"
                  onClick={() => changeMonthBy(-1)}
                >
                  <PrevIcon className="w-5 h-5" />
                </button>

                <div className="flex-1 h-[35px] convex bg-surface rounded-lg px-2 flex items-center justify-center">
                  <select
                    value={monthInput}
                    onChange={handleMonthChange}
                    className="w-full h-full bg-transparent outline-none text-center appearance-none cursor-pointer"
                  >
                    <option value="">--</option>
                    {monthOptions.map((month) => (
                      <option key={month.value} value={month.value}>
                        {t(month.label)}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  className="w-[35px] h-[35px] flex justify-center items-center bg-surface convex rounded-full"
                  onClick={() => changeMonthBy(1)}
                >
                  <NextIcon className="w-5 h-5" />
                </button>
              </div>

              <button
                onClick={() => {
                  const defaults = getCurrentMonthDefaults();
                  resetFilterSelections();
                  setYearInput(defaults.year);
                  setMonthInput(defaults.month);
                  setFromDate(defaults.from);
                  setToDate(defaults.to);
                }}
                className="w-[60px] h-[30px] convex rounded-lg bg-surface"
              >
                {t("today")}
              </button>

              <div
                className="w-[30px] h-[30px] convex bg-surface flex justify-center items-center ml-2"
                onClick={() => setShowCustomDate((prev) => !prev)}
              >
                <GearIcon className="w-[22px] h-[22px]" />
              </div>
            </AnimatedSection>

            <AnimatedSection
              className="w-10/11 h-[40px] flex items-center justify-between gap-1 relative"
              index={2}
            >
              {typeScrollState.canScrollLeft && (
                <span className="flex-none w-[18px] text-center absolute left-0 -translate-x-[20px] flex justify-center items-center">
                  <DoubleBackIcon className="w-[18px]" />
                </span>
              )}
              <div
                ref={typeListScrollRef}
                onScroll={updateTypeScrollState}
                className="w-full overflow-x-auto py-1"
              >
                <div
                  ref={typeListContentRef}
                  className="flex w-max gap-2 items-center"
                >
                  {typeList.map((el, idx) => {
                    const selected = selectedTypeIds.includes(el.expenseTypeId);
                    return (
                      <AnimatedSection
                        key={el.expenseTypeId}
                        index={1}
                        delay={idx > 5 ? 0 : idx * 32}
                        className={`flex-none convex px-2 py-1 cursor-pointer ${selected ? "bg-primary text-text-reverse" : "bg-surface"}`}
                        onClick={() => toggleType(el.expenseTypeId)}
                      >
                        {el.expenseName}
                      </AnimatedSection>
                    );
                  })}
                </div>
              </div>
              {typeScrollState.canScrollRight && (
                <span className="flex-none w-[18px] text-center absolute right-0 translate-x-[20px]  flex justify-center items-center">
                  <DoubleForwardIcon className="w-[18px]" />
                </span>
              )}
            </AnimatedSection>

            <div className="w-10/11 h-[40px] flex items-center justify-between gap-2">
              {paidUsers.length > 1 ? (
                <AnimatedSection
                  className="w-10/11 h-[40px] flex items-center gap-1"
                  index={3}
                >
                  {paidUsers.map((el, idx) => {
                    const selected = selectedPaidUserIds.includes(
                      el.paidUserId,
                    );
                    return (
                      <AnimatedSection
                        key={el.paidUserId}
                        index={1}
                        delay={idx * 32}
                        className={`flex-none convex px-2 py-1 cursor-pointer ${selected ? (user?.userName === el.userName ? "bg-accent text-text-reverse" : "bg-friend text-text-reverse") : "bg-surface"}`}
                        onClick={() => togglePaidUser(el.paidUserId)}
                      >
                        {el.userName}
                      </AnimatedSection>
                    );
                  })}
                </AnimatedSection>
              ) : (
                <div />
              )}
              {/* count and total area */}
              <AnimatedSection className="flex-none flex text-sm">
                <p>{t("count")}:</p>&nbsp;
                <span className="font-bold">{transSummary.count}</span>
                &nbsp;
                <p>{t("total")}:</p>&nbsp;
                <NumericFormat
                  className="font-bold"
                  value={transSummary.total}
                  displayType="text"
                  thousandSeparator=","
                  decimalScale={2}
                  fixedDecimalScale={true}
                />
              </AnimatedSection>
            </div>

            <AnimatedSection className="w-11/12 flex flex-col gap-2 mb-2">
              {hasTrans
                ? trans.map((el, idx) => (
                    <AnimatedSection
                      index={1}
                      delay={idx > 10 ? 0 : idx * 32}
                      key={el.tranId}
                      className="w-full min-h-[30px] convex bg-surface flex flex-col p-2 gap-1 items-center cursor-pointer"
                      onClick={(e) => hdlSelectedTran(e, el)}
                    >
                      <div className="w-full flex gap-1 h-[40px] flex-none justify-between px-1 items-center">
                        <AnimatedSection
                          index={1}
                          delay={idx > 10 ? 0 : idx * 32 * 2}
                          className="flex-1 text-[16px]"
                        >
                          {el.expenseType?.expenseName}
                        </AnimatedSection>
                        <AnimatedSection
                          index={1}
                          delay={idx > 10 ? 0 : idx * 32 * 3}
                        >
                          <NumericFormat
                            className="flex-none w-[120px] text-right text-[20px] font-bold"
                            value={el.totalAmt}
                            displayType="text"
                            thousandSeparator=","
                            decimalScale={2}
                            fixedDecimalScale
                          />
                        </AnimatedSection>
                      </div>
                      <div className="w-full px-1 flex gap-1 justify-between items-center">
                        <AnimatedSection
                          index={1}
                          delay={idx > 10 ? 0 : idx * 32 * 4}
                          className="flex gap-1 items-center"
                        >
                          <div
                            className={`convex h-[22px] px-2 flex justify-center items-center text-[12px] text-text-reverse ${user.userId === el.paidUserId ? "bg-accent" : "bg-friend"}`}
                          >
                            {el.paidUser?.userName}
                          </div>
                          {el.isHavePhoto && (
                            <CameraIcon className="w-[16px] h-[16px]" />
                          )}
                          {el.remark && (
                            <p className="text-[14px]">
                              {" | "}
                              <span className="italic">{el.remark}</span>
                            </p>
                          )}
                        </AnimatedSection>
                        <AnimatedSection
                          index={1}
                          delay={idx > 10 ? 0 : idx * 32 * 5}
                          className="flex items-center gap-1 text-[15px]"
                        >
                          <span>(</span>
                          <NumericFormat
                            className="text-center"
                            value={
                              user.userId === el.paidUserId
                                ? el.myPortion * 100
                                : (1 - Number(el.myPortion)) * 100
                            }
                            displayType="text"
                            thousandSeparator=","
                            decimalScale={0}
                            fixedDecimalScale
                            suffix="%"
                          />
                          <span>)</span>
                          <NumericFormat
                            className="text-right"
                            value={
                              user.userId === el.paidUserId
                                ? el.myAmt
                                : el.otherAmt
                            }
                            displayType="text"
                            thousandSeparator=","
                            decimalScale={2}
                            fixedDecimalScale
                          />
                        </AnimatedSection>
                      </div>
                      <div className="w-full px-1 flex gap-1 justify-between items-center mt-1 relative">
                        <AnimatedSection
                          index={1}
                          delay={idx > 10 ? 0 : idx * 32 * 6}
                          className="w-[150px] flex-none flex items-center gap-1"
                        >
                          <p className="text-text-50 text-[12px]">{t("by")}</p>
                          <div
                            className={`text-[12px] w-[18px] h-[18px] flex-none convex px-1 flex justify-center items-center text-text-reverse ${el.user?.userName === user.userName ? "bg-accent" : "bg-friend"}`}
                          >
                            {el.user?.userName.charAt(0)}
                          </div>
                          <p className="text-[12px] ml-1 text-text-50">
                            {formatDateTime(el.recordDate, i18n.language)}
                          </p>
                        </AnimatedSection>
                        <AnimatedSection
                          index={1}
                          delay={idx > 10 ? 0 : idx * 32 * 7}
                          className="flex-1 flex gap-[2px] justify-end translate-x-1 flex-wrap"
                        >
                          {el.tagTrans.map((tagTran, tagIdx) => (
                            <AnimatedSection
                              index={1}
                              delay={tagIdx > 10 ? 0 : tagIdx * 50}
                              key={tagIdx}
                              className="px-2 py-1 convex text-[13px] h-[20px] text-text bg-tag text-text-reverse flex justify-center items-center"
                            >
                              {tagTran?.tag?.tagTxt}
                            </AnimatedSection>
                          ))}
                        </AnimatedSection>
                      </div>
                    </AnimatedSection>
                  ))
                : !isLoad && (
                    <div className="flex flex-col justify-center items-center m-4 gap-2 text-text/50">
                      <NoTrans className="w-[40px] h-[40px]" />
                      <p className="text-center">{t("noRecordFound")}</p>
                    </div>
                  )}
            </AnimatedSection>
          </div>
          {showToTop && (
            <AnimatedSection
              className="w-[44px] h-[44px] convex-full fixed bottom-19 left-1/2 -translate-x-1/2 bg-primary flex justify-center items-center animate-fade-in"
              onClick={hdlToTop}
            >
              <ToTopIcon className="w-[36px] h-[36px] text-text-reverse" />
            </AnimatedSection>
          )}
          {/* <Footer /> */}
        </>
      )}
    </div>
  );
}

export default Trans;
