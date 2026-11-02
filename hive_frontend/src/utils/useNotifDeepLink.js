import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

// Reads ?id= and ?tab= from the URL, hands them to `onOpen`, then clears
// them so a refresh doesn't reopen the record and the same notification
// can be clicked again.
export default function useNotifDeepLink(onOpen) {
    const [searchParams, setSearchParams] = useSearchParams();
    const id  = searchParams.get("id");
    const tab = searchParams.get("tab");

    useEffect(() => {
        if (!id && !tab) return;
        onOpen({ id, tab });
        setSearchParams({}, { replace: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, tab]);
}