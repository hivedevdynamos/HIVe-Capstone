import { useState } from "react";
import AccountAppealModal from "./AccountAppealModal.jsx";

function DisabledAccountNotice({ email, className = "", onOpenChange }) {
    const [open, setOpen] = useState(false);

    const toggle = (value) => {
        setOpen(value);
        onOpenChange?.(value);
    };

    return (
        <>
            <div role="alert" className={className}>
                Your account has been disabled by an administrator.{" "}
                <button type="button" onClick={() => toggle(true)} className="font-bold underline">
                    Submit an appeal
                </button>
            </div>
            <AccountAppealModal
                isOpen={open}
                onClose={() => toggle(false)}
                initialEmail={email}
            />
        </>
    );
}

export default DisabledAccountNotice;