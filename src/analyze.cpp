// Analyze recorded BPM pairs. No pulse synthesis, interpolation or lag fitting.
#include <algorithm>
#include <cmath>
#include <filesystem>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <map>
#include <optional>
#include <set>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>

struct Observation {
    std::string participant, stage;
    int index, source_row;
    double reference;
    std::optional<double> fitbit, xiaomi;
};

std::vector<std::string> split(const std::string& line) {
    std::vector<std::string> fields;
    std::size_t start = 0;
    for (;;) {
        auto end = line.find(',', start);
        fields.push_back(line.substr(start, end - start));
        if (end == std::string::npos) return fields;
        start = end + 1;
    }
}

double number(const std::string& text) {
    std::size_t used = 0;
    double value = std::stod(text, &used);
    if (used != text.size() || !std::isfinite(value) || value <= 0)
        throw std::runtime_error("Expected a positive finite number");
    return value;
}

int integer(const std::string& text) {
    double value = number(text);
    if (std::floor(value) != value || value > 10000000)
        throw std::runtime_error("Invalid integer");
    return static_cast<int>(value);
}

std::vector<Observation> read(const std::string& path) {
    std::ifstream file(path);
    if (!file) throw std::runtime_error("Cannot open input");
    std::string line;
    std::getline(file, line);
    if (!line.empty() && line.back() == '\r') line.pop_back();
    if (line != "participant,observation,stage,reference_bpm,fitbit_bpm,xiaomi_bpm,source_row")
        throw std::runtime_error("Unexpected CSV header");
    std::vector<Observation> rows;
    std::map<std::string, int> previous;
    std::set<int> source_rows;
    const std::set<std::string> stages{"rest", "recovery", "stage_1", "stage_2", "stage_3", "stage_4", "stage_5", "stage_6"};
    while (std::getline(file, line)) {
        if (!line.empty() && line.back() == '\r') line.pop_back();
        if (line.empty()) continue;
        auto f = split(line);
        if (f.size() != 7 || f[0].size() != 3 || f[0][0] != 'P' ||
            f[0][1] < '0' || f[0][1] > '9' || f[0][2] < '0' || f[0][2] > '9' || !stages.count(f[2]))
            throw std::runtime_error("Invalid row identifier, stage or column count");
        Observation row{f[0], f[2], integer(f[1]), integer(f[6]), number(f[3]), {}, {}};
        if (row.index != previous[row.participant] + 1 || !source_rows.insert(row.source_row).second)
            throw std::runtime_error("Duplicate or nonconsecutive observation/source row");
        previous[row.participant] = row.index;
        if (!f[4].empty()) row.fitbit = number(f[4]);
        if (!f[5].empty()) row.xiaomi = number(f[5]);
        rows.push_back(row);
    }
    if (file.bad() || rows.empty()) throw std::runtime_error("Input empty or unreadable");
    return rows;
}

void nullable(std::ostream& out, std::optional<double> value) {
    if (value) out << *value;
    else out << "null";
}

void metrics(std::ostream& out, const std::vector<const Observation*>& rows, bool fitbit) {
    std::size_t paired = 0, large = 0;
    double absolute = 0, signed_sum = 0, percent = 0, maximum = 0;
    std::map<std::string, std::pair<double, int>> participants;
    for (auto row : rows) {
        auto value = fitbit ? row->fitbit : row->xiaomi;
        if (!value) continue;
        double difference = *value - row->reference;
        double error = std::abs(difference);
        ++paired;
        large += error > 10.0;
        absolute += error;
        signed_sum += difference;
        percent += error / row->reference * 100.0;
        maximum = std::max(maximum, error);
        auto& p = participants[row->participant];
        p.first += error;
        ++p.second;
    }
    out << "{\"paired\":" << paired << ",\"rows\":" << rows.size()
        << ",\"participants\":" << participants.size() << ",\"available_fraction\":";
    nullable(out, rows.empty() ? std::nullopt : std::optional<double>(double(paired) / rows.size()));
    auto mean = [&](double total) -> std::optional<double> {
        return paired ? std::optional<double>(total / paired) : std::nullopt;
    };
    out << ",\"mae\":"; nullable(out, mean(absolute));
    out << ",\"bias\":"; nullable(out, mean(signed_sum));
    out << ",\"mape\":"; nullable(out, mean(percent));
    out << ",\"large_error_fraction\":"; nullable(out, mean(double(large)));
    out << ",\"max_error\":"; nullable(out, paired ? std::optional<double>(maximum) : std::nullopt);
    double macro = 0;
    for (const auto& p : participants) macro += p.second.first / p.second.second;
    out << ",\"participant_mean_mae\":";
    nullable(out, participants.empty() ? std::nullopt : std::optional<double>(macro / participants.size()));
    out << '}';
}

int main(int argc, char** argv) {
    if (argc != 3) { std::cerr << "Usage: analyze measurements.csv analysis.json\n"; return 2; }
    try {
        auto input = std::filesystem::weakly_canonical(argv[1]);
        auto output = std::filesystem::weakly_canonical(argv[2]);
        if (input == output || (std::filesystem::exists(output) && std::filesystem::equivalent(input, output)))
            throw std::runtime_error("Output must not overwrite input");
        auto rows = read(argv[1]);
        std::set<std::string> people{"all"}, stages{"all"};
        for (const auto& r : rows) { people.insert(r.participant); stages.insert(r.stage); }
        std::ofstream out(argv[2]);
        if (!out) throw std::runtime_error("Cannot create output");
        out << std::setprecision(12) << "{\"threshold_bpm\":10,\"observations\":[";
        bool first = true;
        for (const auto& r : rows) {
            if (!first) out << ',';
            first = false;
            out << "{\"participant\":\"" << r.participant << "\",\"stage\":\"" << r.stage
                << "\",\"index\":" << r.index << ",\"source_row\":" << r.source_row
                << ",\"ecg\":" << r.reference << ",\"fitbit\":";
            nullable(out, r.fitbit); out << ",\"xiaomi\":"; nullable(out, r.xiaomi); out << '}';
        }
        out << "],\"groups\":[";
        first = true;
        for (const auto& person : people) for (const auto& stage : stages) for (bool matched : {false, true}) {
            std::vector<const Observation*> selected;
            for (const auto& r : rows)
                if ((person == "all" || r.participant == person) && (stage == "all" || r.stage == stage) &&
                    (!matched || (r.fitbit && r.xiaomi))) selected.push_back(&r);
            if (!first) out << ',';
            first = false;
            out << "{\"participant\":\"" << person << "\",\"stage\":\"" << stage
                << "\",\"mode\":\"" << (matched ? "matched" : "available") << "\",\"fitbit\":";
            metrics(out, selected, true); out << ",\"xiaomi\":"; metrics(out, selected, false); out << '}';
        }
        out << "]}\n";
        out.close();
        if (!out) throw std::runtime_error("Output write failed");
        std::cout << "Analyzed " << rows.size() << " recorded observations.\n";
    } catch (const std::exception& error) { std::cerr << error.what() << '\n'; return 1; }
}
