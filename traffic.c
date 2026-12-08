#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>

typedef struct {
    char name[16];
    int vehicles;
    int waiting_time;
    double history_weight;
    int emergency_level;
    int accident;
    int pedestrian;
    double congestion_score;
    double original_score;
} Road;

Road roads[4];
int sim_step = 0;

void print_error(const char* type, const char* msg, const char* road) {
    printf("{\"error\":true,\"error_type\":\"%s\",\"error_message\":\"%s\",\"affected_road\":\"%s\"}", type, msg, road);
    exit(0);
}

int extract_int(const char* str, const char* key) {
    char search[64];
    sprintf(search, "\"%s\":", key);
    const char* ptr = strstr(str, search);
    if (!ptr) {
        sprintf(search, "\"%s\": ", key);
        ptr = strstr(str, search);
    }
    if (!ptr) return -1;
    ptr += strlen(search);
    int val = 0;
    sscanf(ptr, "%d", &val);
    return val;
}

double extract_double(const char* str, const char* key) {
    char search[64];
    sprintf(search, "\"%s\":", key);
    const char* ptr = strstr(str, search);
    if (!ptr) {
        sprintf(search, "\"%s\": ", key);
        ptr = strstr(str, search);
    }
    if (!ptr) return -1.0;
    ptr += strlen(search);
    double val = 0;
    sscanf(ptr, "%lf", &val);
    return val;
}

int extract_bool(const char* str, const char* key) {
    char search[64];
    sprintf(search, "\"%s\":", key);
    const char* ptr = strstr(str, search);
    if (!ptr) {
        sprintf(search, "\"%s\": ", key);
        ptr = strstr(str, search);
    }
    if (!ptr) return -1;
    ptr += strlen(search);
    while(*ptr == ' ') ptr++;
    if (strncmp(ptr, "true", 4) == 0) return 1;
    if (strncmp(ptr, "false", 5) == 0) return 0;
    return -1;
}

int main() {
    char buffer[16384];
    size_t len = fread(buffer, 1, sizeof(buffer)-1, stdin);
    buffer[len] = '\0';
    
    const char* ptr = strstr(buffer, "\"simulation_step\":");
    if (!ptr) ptr = strstr(buffer, "\"simulation_step\": ");
    if (ptr) {
        sscanf(ptr + 18, "%d", &sim_step);
    } else {
        print_error("invalid_json", "Missing simulation_step", "");
    }
    
    const char* road_names[4] = {"North", "South", "East", "West"};
    for (int i = 0; i < 4; i++) {
        strcpy(roads[i].name, road_names[i]);
        char search_name[32];
        sprintf(search_name, "\"name\":\"%s\"", road_names[i]);
        const char* rp = strstr(buffer, search_name);
        if (!rp) {
            sprintf(search_name, "\"name\":\"%s\"", road_names[i]);
            rp = strstr(buffer, search_name);
        }
        if (!rp) {
            sprintf(search_name, "\"name\": \"%s\"", road_names[i]);
            rp = strstr(buffer, search_name);
        }
        if(!rp) print_error("invalid_road_name", "Missing road block", road_names[i]);
        
        const char* end_rp = strchr(rp, '}');
        if(!end_rp) end_rp = buffer + len;
        
        char block[1024];
        int block_len = end_rp - rp;
        if(block_len >= 1024) block_len = 1023;
        strncpy(block, rp, block_len);
        block[block_len] = '\0';
        
        roads[i].vehicles = extract_int(block, "vehicles");
        roads[i].waiting_time = extract_int(block, "waiting_time");
        roads[i].history_weight = extract_double(block, "history_weight");
        roads[i].emergency_level = extract_int(block, "emergency_level");
        roads[i].accident = extract_bool(block, "accident");
        roads[i].pedestrian = extract_bool(block, "pedestrian");
        
        if(roads[i].vehicles < 0 || roads[i].vehicles > 100) print_error("invalid_vehicle_count", "Vehicles out of range (0-100)", roads[i].name);
        if(roads[i].waiting_time < 0) print_error("invalid_waiting_time", "Waiting time negative", roads[i].name);
        if(roads[i].history_weight < 0.5 || roads[i].history_weight > 5.0) print_error("invalid_json", "History weight out of bounds", roads[i].name);
        if(roads[i].emergency_level < 0 || roads[i].emergency_level > 3) print_error("invalid_emergency_level", "Emergency level out of range", roads[i].name);
        if(roads[i].accident == -1) print_error("invalid_json", "Invalid accident format", roads[i].name);
        if(roads[i].pedestrian == -1) print_error("invalid_json", "Invalid pedestrian format", roads[i].name);
    }
    
    int deadlock_count = 0;
    for(int i=0; i<4; i++) {
        if(roads[i].vehicles >= 45) deadlock_count++;
    }
    
    int deadlock_detected = 0;
    char most_congested_road[16] = "";
    int max_veh = -1;
    if(deadlock_count == 4) {
        deadlock_detected = 1;
        for(int i=0; i<4; i++) {
            if(roads[i].vehicles > max_veh) {
                max_veh = roads[i].vehicles;
                strcpy(most_congested_road, roads[i].name);
            }
        }
    }
    
    for(int i=0; i<4; i++) {
        roads[i].original_score = (roads[i].vehicles * 1.0) + (roads[i].waiting_time * 0.8) + (roads[i].history_weight * 1.2);
        if(roads[i].pedestrian) roads[i].original_score += 5.0;
        roads[i].congestion_score = roads[i].original_score;
        if(roads[i].accident) roads[i].congestion_score *= 0.5;
    }
    
    int selected_road = -1;
    char signal_reason[32] = "";
    int emergency_override = 0;
    int max_em_level = 0;
    
    for(int i=0; i<4; i++) {
        if(roads[i].emergency_level > max_em_level) {
            max_em_level = roads[i].emergency_level;
        }
    }
    
    if(max_em_level > 0) {
        emergency_override = 1;
        strcpy(signal_reason, "emergency");
        for(int i=0; i<4; i++) {
            if(roads[i].emergency_level == max_em_level) {
                selected_road = i;
                break;
            }
        }
    } else {
        int starvation_possible = 0;
        double max_starv_score = -1.0;
        for(int i=0; i<4; i++) {
            if(roads[i].waiting_time >= 5) {
                starvation_possible = 1;
                if(roads[i].congestion_score > max_starv_score) {
                    max_starv_score = roads[i].congestion_score;
                    selected_road = i;
                }
            }
        }
        if(starvation_possible) {
            strcpy(signal_reason, "starvation");
        } else {
            double max_score = -1.0;
            for(int i=0; i<4; i++) {
                if(roads[i].congestion_score > max_score) {
                    max_score = roads[i].congestion_score;
                    selected_road = i;
                }
            }
            if(max_score >= 0) {
                strcpy(signal_reason, "congestion");
            }
        }
    }
    
    if(selected_road == -1) {
        selected_road = 0;
        strcpy(signal_reason, "congestion");
    }
    
    printf("{");
    printf("\"error\":false,");
    printf("\"simulation_step\":%d,", sim_step);
    printf("\"green_road\":\"%s\",", roads[selected_road].name);
    printf("\"signal_reason\":\"%s\",", signal_reason);
    printf("\"emergency_override\":%s,", emergency_override ? "true" : "false");
    printf("\"emergency_level_active\":%d,", max_em_level);
    
    printf("\"starvation_detected\":{");
    int first = 1;
    for(int i=0; i<4; i++) {
        if(roads[i].waiting_time >= 5) {
            if(!first) printf(",");
            printf("\"%s\":%d", roads[i].name, roads[i].waiting_time);
            first = 0;
        }
    }
    printf("},");
    
    printf("\"spillback_warning\":{");
    first = 1;
    for(int i=0; i<4; i++) {
        if(roads[i].vehicles > 50) {
            if(!first) printf(",");
            printf("\"%s\":%d", roads[i].name, roads[i].vehicles);
            first = 0;
        }
    }
    printf("},");
    
    printf("\"queue_overflow_warning\":{");
    first = 1;
    for(int i=0; i<4; i++) {
        if(roads[i].vehicles >= 70) {
            if(!first) printf(",");
            printf("\"%s\":%d", roads[i].name, roads[i].vehicles);
            first = 0;
        }
    }
    printf("},");
    
    printf("\"deadlock_detected\":%s,", deadlock_detected ? "true" : "false");
    if(deadlock_detected) {
        printf("\"most_congested_road\":\"%s\",", most_congested_road);
        printf("\"recovery_percentage\":50,");
    } else {
        printf("\"most_congested_road\":null,");
        printf("\"recovery_percentage\":0,");
    }
    
    printf("\"accident_impact\":{");
    first = 1;
    for(int i=0; i<4; i++) {
        if(roads[i].accident) {
            if(!first) printf(",");
            printf("\"%s\":{\"original_score\":%.2f,\"adjusted_score\":%.2f,\"impact_factor\":0.5}", 
                roads[i].name, roads[i].original_score, roads[i].congestion_score);
            first = 0;
        }
    }
    printf("},");
    
    int next_vehicles[4];
    int next_waiting_time[4];
    for(int i=0; i<4; i++) {
        if(i == selected_road) {
            next_vehicles[i] = (int)(roads[i].vehicles * 0.8);
            if(next_vehicles[i] < 0) next_vehicles[i] = 0;
            next_waiting_time[i] = 0;
        } else {
            next_vehicles[i] = roads[i].vehicles;
            next_waiting_time[i] = roads[i].waiting_time + 1;
        }
    }
    
    printf("\"updated_vehicles\":{");
    printf("\"North\":%d,\"South\":%d,\"East\":%d,\"West\":%d", next_vehicles[0], next_vehicles[1], next_vehicles[2], next_vehicles[3]);
    printf("},");
    
    printf("\"road_metrics\":[");
    for(int i=0; i<4; i++) {
        printf("{");
        printf("\"name\":\"%s\",", roads[i].name);
        printf("\"vehicles\":%d,", next_vehicles[i]);
        printf("\"waiting_time\":%d,", next_waiting_time[i]);
        printf("\"history_weight\":%.1f,", roads[i].history_weight);
        printf("\"congestion_score\":%.2f,", roads[i].congestion_score);
        printf("\"signal_state\":\"%s\",", i == selected_road ? "GREEN" : "RED");
        printf("\"signal_reason\":\"%s\"", i == selected_road ? signal_reason : "none");
        printf("}%s", i < 3 ? "," : "");
    }
    printf("],");
    
    int next_total_vehicles = next_vehicles[0] + next_vehicles[1] + next_vehicles[2] + next_vehicles[3];
    double sum_waiting = next_waiting_time[0] + next_waiting_time[1] + next_waiting_time[2] + next_waiting_time[3];
    double avg_waiting = sum_waiting / 4.0;
    double efficiency = 100.0 - (avg_waiting * 10.0);
    if(efficiency < 0) efficiency = 0;
    if(efficiency > 100) efficiency = 100;
    
    printf("\"performance_metrics\":{");
    printf("\"total_vehicles\":%d,", next_total_vehicles);
    printf("\"average_waiting_time\":%.2f,", avg_waiting);
    printf("\"system_efficiency\":%.1f", efficiency);
    printf("}");
    
    printf("}");
    return 0;
}
