export const lessons = (() => {
  const show = value => typeof value === "string" ? JSON.stringify(value) :
    Array.isArray(value) ? "[" + value.map(show).join(", ") + "]" : String(value);
  const frame = (title, text, line, columns, result, active = -1, notes) =>
    ({ title, text, line, columns, result, active, notes });
  const check = (question, options, correct, explanation) =>
    ({ question, options, correct, explanation });

  const numbers = [2, 7, 4, 9, 6];
  const stages = (...items) => items.map(([label, detail, phase]) => ({ label, detail, phase }));
  const pipeline = (input, ops, terminalLine) => {
    const result = [];
    const empty = () => [input, ...ops.map(() => []), [...result]];
    const trace = [
      frame("Start with a source", "stream() creates a stream over the list. The source elements are still waiting to be read.", 1, empty(), null, 0),
      frame("Wait for the terminal operation", "Intermediate operations describe what to do. toList() starts traversal, and this sequential pipeline handles one element at a time.", terminalLine, empty(), null, ops.length + 1),
    ];
    for (const item of input) {
      let value = item;
      const columns = empty();
      columns[0] = [item];
      let kept = true;
      for (const [index, op] of ops.entries()) {
        const next = op.apply(value);
        kept = next.length > 0;
        columns[index + 1] = next;
        trace.push(frame(op.title(value), op.text(value, next), index + 2, columns.map(values => [...values]), show(result), index + 1,
          kept ? undefined : { [index + 1]: "Filtered out" }));
        if (!kept) break;
        [value] = next;
      }
      if (kept) {
        result.push(value);
        columns[ops.length + 1] = [...result];
        trace.push(frame("Add " + show(value) + " to the result", "The terminal operation receives this element. The source list is unchanged.", terminalLine, columns, show(result), ops.length + 1));
      }
    }
    trace.push(frame("Read the final result", "The collected list keeps the encounter order of the elements that reached it.", terminalLine, [input, ...ops.map(() => []), [...result]], show(result), ops.length + 1));
    return trace;
  };
  const even = {
    apply: n => n % 2 === 0 ? [n] : [],
    title: n => "Check " + n + " with filter",
    text: (n, next) => n + " % 2 is " + (n % 2) + ". " + (next.length ? "The predicate returns true, so " + n + " keeps moving." : "The predicate returns false, so this element goes no farther."),
  };
  const square = {
    apply: n => [n * n],
    title: n => "Square " + n + " with map",
    text: (n, next) => "The mapper returns " + n + " × " + n + ", which is " + next[0] + ".",
  };

  return [
    {
      id: "pipeline", group: "Stream fundamentals", nav: "Stream pipelines", title: "Build a stream pipeline",
      description: "Follow a number from the source list through a filter and a mapper, all the way into the result.",
      stages: stages(["Source", "List<Integer>", "source"], ["Filter", "keep evens", "intermediate"], ["Map", "square each", "intermediate"], ["Result", "toList()", "terminal"]),
      code: ["var numbers = List.of(2, 7, 4, 9, 6);", "var result = numbers.stream()", "    .filter(n -> n % 2 == 0)", "    .map(n -> n * n)", "    .toList();"],
      trace: pipeline(numbers, [even, square], 4),
      quiz: check("What happens to 7?", ["It is squared to 49.", "It stops at filter.", "It appears unchanged."], 1, "7 is odd, so the predicate rejects it before map runs."),
    },
    {
      id: "filter", group: "Stream fundamentals", nav: "Filtering elements", title: "Keep matches with filter",
      description: "Use a Predicate to decide which elements continue through a stream.",
      stages: stages(["Source", "List<Integer>", "source"], ["Filter", "n % 2 == 0", "intermediate"], ["Result", "toList()", "terminal"]),
      code: ["var numbers = List.of(2, 7, 4, 9, 6);", "var result = numbers.stream()", "    .filter(n -> n % 2 == 0)", "    .toList();"],
      trace: pipeline(numbers, [even], 3),
      quiz: check("What does the lambda passed to filter return?", ["A boolean", "An integer", "A list"], 0, "A Predicate returns a boolean for each element."),
    },
    {
      id: "map", group: "Stream fundamentals", nav: "Transforming elements", title: "Transform values with map",
      description: "Apply a function to each element and follow the transformed values into a new list.",
      stages: stages(["Source", "List<Integer>", "source"], ["Map", "n * n", "intermediate"], ["Result", "toList()", "terminal"]),
      code: ["var numbers = List.of(2, 7, 4, 9, 6);", "var result = numbers.stream()", "    .map(n -> n * n)", "    .toList();"],
      trace: pipeline(numbers, [square], 3),
      quiz: check("How many elements does this map produce?", ["Three", "Five", "One"], 1, "map produces one output for each of these five inputs."),
    },
    {
      id: "flatmap", group: "Stream fundamentals", nav: "Flattening nested lists", title: "Flatten nested lists with flatMap",
      description: "Open each inner list and let its elements flow into a single stream.",
      stages: stages(["Source", "List<List<String>>", "source"], ["FlatMap", "List::stream", "intermediate"], ["Result", "toList()", "terminal"]),
      code: ["var groups = List.of(List.of(\"Ada\", \"Lin\"),", "    List.<String>of(), List.of(\"Sam\"));", "var result = groups.stream()", "    .flatMap(List::stream)", "    .toList();"],
      trace: (() => {
        const groups = [["Ada", "Lin"], [], ["Sam"]];
        const result = [];
        return [
          frame("Start with three groups", "The outer list contains three elements, each an inner list.", 2, [groups, [], []], null, 0),
          ...groups.flatMap(group => {
            const before = [...result];
            result.push(...group);
            return [
              frame("Open " + show(group), group.length ? "List::stream opens a stream over this inner list." : "The empty list contributes zero values.", 3, [[group], group, before], show(before), 1,
                group.length ? undefined : { 1: "Empty stream" }),
              ...(group.length ? [frame("Collect this group's values", "The terminal operation receives the group's elements in order.", 4, [[group], group, [...result]], show(result), 2)] : []),
            ];
          }),
          frame("Read the flattened result", "The final list contains individual names in encounter order.", 4, [groups, [], [...result]], show(result), 2),
        ];
      })(),
      quiz: check("What does the empty inner list contribute?", ["A null", "An empty list in the result", "Zero elements"], 2, "An empty stream has no elements to forward."),
    },
    {
      id: "lambdas", group: "Lambdas & interfaces", nav: "Lambda expressions", title: "Pass behavior with a lambda",
      description: "See how a lambda becomes the implementation of a functional interface, then runs when you call its method.",
      view: "Lambda trace",
      stages: stages(["Argument", "String"], ["Lambda", "Function.apply"], ["Result", "Integer"]),
      code: ["Function<String, Integer> length =", "    word -> word.length();", "var result = length.apply(\"stream\");"],
      trace: [
        frame("Give the lambda a target type", "Function<String, Integer> supplies the parameter and return types for the lambda.", 0, [[], [], []], null, 1),
        frame("Define the function body", "Java infers that word is a String. The expression body becomes the return value each time apply is called.", 1, [[], ["word.length()"], []], null, 1),
        frame("Call apply", "The argument \"stream\" becomes word. Its length is 6, and Java boxes the int as Integer.", 2, [["stream"], ["word.length()"], [6]], "6", 2),
      ],
      quiz: check("When does word.length() run?", ["When apply is called", "When the import loads", "When the variable is declared"], 0, "The lambda body runs when apply invokes it."),
    },
    {
      id: "references", group: "Lambdas & interfaces", nav: "Method references", title: "Refer to an existing method",
      description: "Use String::length where Java expects a function that takes a String and returns its length.",
      view: "Method reference trace",
      stages: stages(["Receiver", "String instance"], ["Method", "String::length"], ["Result", "Integer"]),
      code: ["Function<String, Integer> length =", "    String::length;", "var result = length.apply(\"lambda\");"],
      trace: [
        frame("Read the target type", "Function<String, Integer> says the function takes a String and returns an Integer.", 0, [[], [], []], null, 1),
        frame("Reference an instance method", "String::length acts like word -> word.length(). The incoming String supplies the receiver of length().", 1, [[], ["String::length"], []], null, 1),
        frame("Run the referenced method", "apply passes \"lambda\" as the receiver. The call to length() produces 6.", 2, [["lambda"], ["length()"], [6]], "6", 2),
      ],
      quiz: check("What is the receiver of length() here?", ["The String passed to apply", "The Function object", "The Integer result"], 0, "The String argument passed to apply receives the length() call."),
    },
    {
      id: "reduce", group: "Terminal operations", nav: "Reducing to a value", title: "Combine values with reduce",
      description: "Watch an accumulator combine each input into a single result, beginning with an identity value.",
      stages: stages(["Source", "List<Integer>", "source"], ["Combine", "reduce()", "terminal"], ["Accumulator", "Integer", "result"]),
      code: ["var numbers = List.of(3, 5, 2, 8);", "var result = numbers.stream()", "    .reduce(0, (acc, n) -> acc + n);"],
      trace: (() => {
        const input = [3, 5, 2, 8];
        let sum = 0;
        return [
          frame("Start with the identity", "The terminal operation starts at 0, the identity for addition.", 2, [input, [], [0]], "0", 2),
          ...input.map(n => {
            const expression = sum + " + " + n;
            sum += n;
            return frame("Add " + n + " to the accumulator", "Apply " + expression + ". The new accumulator is " + sum + ".", 2, [[n], [expression], [sum]], String(sum), 1);
          }),
          frame("Return the accumulator", "With every input consumed, reduce returns the final accumulator.", 2, [input, [], [sum]], String(sum), 2),
        ];
      })(),
      quiz: check("What would this reduction return on an empty stream?", ["null", "0", "An empty list"], 1, "The overload with an identity returns that identity when the stream is empty."),
    },
    {
      id: "find-first", group: "Terminal operations", nav: "Short-circuiting a stream", title: "Stop early with findFirst",
      description: "Follow an ordered sequential stream until the first matching element reaches findFirst.",
      stages: stages(["Source", "List<Integer>", "source"], ["Filter", "keep evens", "intermediate"], ["First match", "findFirst()", "terminal"]),
      code: ["var numbers = List.of(7, 9, 4, 6);", "var result = numbers.stream()", "    .filter(n -> n % 2 == 0)", "    .findFirst();"],
      trace: [
        frame("Create an ordered stream", "The list supplies encounter order. findFirst will look for the first element that reaches it.", 1, [[7, 9, 4, 6], [], []], null, 0),
        frame("Reject 7", "The predicate returns false for 7.", 2, [[7], [], []], null, 1, { 1: "Filtered out" }),
        frame("Reject 9", "The predicate returns false for 9.", 2, [[9], [], []], null, 1, { 1: "Filtered out" }),
        frame("Accept 4", "The predicate returns true for 4, so it reaches the terminal operation.", 2, [[4], [4], []], null, 1),
        frame("Return Optional[4]", "The result is present. The sequential traversal can stop without checking 6.", 3, [[6], [4], [4]], "Optional[4]", 2, { 0: "Not evaluated" }),
      ],
      quiz: check("Which input is never tested by filter?", ["7", "4", "6"], 2, "The sequential pipeline stops after it finds 4."),
    },
  ];
})();
