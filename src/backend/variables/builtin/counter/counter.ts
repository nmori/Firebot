import type { ReplaceVariable } from "../../../../types/variables";
import { CounterManager } from "../../../counters/counter-manager";

const model: ReplaceVariable = {
    definition: {
        handle: "counter",
        usage: "counter[name]",
        hasSuggestions: true,
        noSuggestionsText: "カウンターがまだ作成されていません。",
        description: "指定したカウンターの値を表示します。",
        categories: ["numbers"],
        possibleDataOutput: ["number"]
    },
    getSuggestions: () => {
        const counters = CounterManager.getAllItems();
        return counters.flatMap(c => ([
            {
                usage: `counter[${c.name}]`,
                description: `${c.name} の現在の値を取得します`
            }
        ]));
    },

    evaluator: (_, name: string) => {
        const counter = CounterManager.getItemByName(name);
        return counter ? counter.value : -1;
    }
};

export default model;