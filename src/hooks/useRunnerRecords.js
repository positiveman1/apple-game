"use client";

// 저장된 런 게임 최고 기록을 읽어 온다. (브라우저에서만 읽을 수 있어서, 화면이 나타난 뒤에 채운다)
//   reloadKey: 이 값이 바뀔 때마다 다시 읽는다. (예: 화면이 바뀌었을 때)
// 돌려주는 값: { easy: { score, meters, stars }, normal: {...} }

import { useEffect, useState } from "react";
import { getAllRecords } from "@/lib/runner/records";

export default function useRunnerRecords(reloadKey) {
    const [records, setRecords] = useState({});

    useEffect(() => {
        setRecords(getAllRecords());
    }, [reloadKey]);

    return records;
}
