package com.matchme.server.service;

import com.matchme.server.entity.User;
import com.matchme.server.entity.User.Gender;
import com.matchme.server.entity.User.LookingFor;
import com.matchme.server.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class DataSeederService {
    
    @Autowired
    private UserRepository userRepository;
    
    @Autowired
    private PasswordEncoder passwordEncoder;
    
    private final Random random = new Random();
    
    private final List<String> firstNames = Arrays.asList(
        "Alex", "Jordan", "Taylor", "Casey", "Morgan", "Riley", "Avery", "Quinn", "Sage", "River",
        "Emma", "Liam", "Olivia", "Noah", "Ava", "Ethan", "Sophia", "Mason", "Isabella", "William",
        "Mia", "James", "Charlotte", "Benjamin", "Amelia", "Lucas", "Harper", "Henry", "Evelyn", "Alexander",
        "Abigail", "Michael", "Emily", "Daniel", "Elizabeth", "Matthew", "Sofia", "Jackson", "Avery", "Sebastian",
        "Ella", "David", "Madison", "Carter", "Scarlett", "Wyatt", "Victoria", "Jayden", "Aria", "John",
        "Grace", "Owen", "Chloe", "Dylan", "Camila", "Luke", "Penelope", "Gabriel", "Riley", "Anthony",
        "Layla", "Isaac", "Lillian", "Grayson", "Nora", "Jack", "Zoey", "Julian", "Mila", "Levi",
        "Aubrey", "Christopher", "Hannah", "Joshua", "Lily", "Andrew", "Addison", "Theodore", "Eleanor", "Caleb",
        "Natalie", "Ryan", "Luna", "Asher", "Savannah", "Nathan", "Brooklyn", "Thomas", "Leah", "Leo"
    );
    
    private final List<String> lastNames = Arrays.asList(
        "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez",
        "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin",
        "Lee", "Perez", "Thompson", "White", "Harris", "Sanchez", "Clark", "Ramirez", "Lewis", "Robinson",
        "Walker", "Young", "Allen", "King", "Wright", "Scott", "Torres", "Nguyen", "Hill", "Flores",
        "Green", "Adams", "Nelson", "Baker", "Hall", "Rivera", "Campbell", "Mitchell", "Carter", "Roberts"
    );
    
    private final List<String> locations = Arrays.asList(
        "Tallinn", "Tartu", "Narva", "Pärnu", "Kohtla-Järve", "Viljandi", "Rakvere", "Maardu", "Sillamäe", "Kuressaare",
        "Võru", "Valga", "Haapsalu", "Jõhvi", "Põlva", "Türi", "Elva", "Saue", "Keila", "Tapa",
        "Paide", "Kiviõli", "Kärdla", "Rapla", "Otepää"
    );
    
    private final List<String> interests = Arrays.asList(
        "Reading", "Traveling", "Photography", "Cooking", "Hiking", "Music", "Movies", "Art", "Sports", "Gaming",
        "Dancing", "Writing", "Yoga", "Fitness", "Technology", "Science", "History", "Fashion", "Gardening", "Volunteering"
    );
    
    private final List<String> hobbies = Arrays.asList(
        "Playing guitar", "Painting", "Rock climbing", "Swimming", "Cycling", "Running", "Chess", "Board games",
        "Knitting", "Woodworking", "Pottery", "Singing", "Acting", "Stand-up comedy", "Magic tricks", "Collecting coins",
        "Bird watching", "Astronomy", "Fishing", "Camping"
    );
    
    private final List<String> musicPreferences = Arrays.asList(
        "Pop", "Rock", "Jazz", "Classical", "Hip-hop", "Electronic", "Country", "R&B", "Indie", "Folk",
        "Blues", "Reggae", "Punk", "Metal", "Alternative", "Soul", "Funk", "Disco", "House", "Techno"
    );
    
    private final List<String> foodPreferences = Arrays.asList(
        "Italian", "Mexican", "Chinese", "Japanese", "Indian", "Thai", "Mediterranean", "French", "American", "Korean",
        "Vietnamese", "Greek", "Spanish", "Lebanese", "Moroccan", "Ethiopian", "Brazilian", "Peruvian", "Turkish", "German"
    );
    
    private final List<String> lifestyles = Arrays.asList(
        "Active and outdoorsy", "Homebody who loves cozy nights", "Social butterfly", "Career-focused", "Family-oriented",
        "Adventure seeker", "Health and wellness enthusiast", "Creative and artistic", "Intellectual and curious", "Laid-back and easygoing",
        "Ambitious and driven", "Spiritual and mindful", "Tech-savvy", "Environmentally conscious", "Foodie and explorer"
    );
    
    public void seedUsers(int count) {
        // if (userRepository.count() > 0) {
        //     System.out.println("Database already contains users. Skipping seeding.");
        //     return;
        // }
        
        System.out.println("Seeding " + count + " users...");
        
        for (int i = 0; i < count; i++) {
            User user = createRandomUser(i);
            userRepository.save(user);
        }
        
        System.out.println("Successfully seeded " + count + " users.");
    }
    
    private User createRandomUser(int index) {
        User user = new User();
        
        String firstName = getRandomItem(firstNames);
        String lastName = getRandomItem(lastNames);
        
        user.setEmail(firstName.toLowerCase() + "." + lastName.toLowerCase() + index + "@example.com");
        user.setPassword(passwordEncoder.encode("password123"));
        user.setFirstName(firstName);
        user.setLastName(lastName);
        user.setAge(random.nextInt(30) + 20); // Age between 20-50
        user.setGender(getRandomGender());
        user.setLookingFor(getRandomLookingFor());
        user.setLocation(getRandomItem(locations));
        
        // Set random coordinates (Estonia coordinates)
        user.setLatitude(57.5 + random.nextDouble() * 2.2); // 57.5-59.7 latitude (Estonia)
        user.setLongitude(21.8 + random.nextDouble() * 6.4); // 21.8-28.2 longitude (Estonia)
        user.setMaxDistance(random.nextInt(150) + 50); // 50-200 km
        
        user.setAbout(generateRandomAbout());
        user.setInterests(getRandomItems(interests, 3));
        user.setHobbies(getRandomItems(hobbies, 2));
        user.setMusicPreferences(getRandomItems(musicPreferences, 3));
        user.setFoodPreferences(getRandomItems(foodPreferences, 2));
        user.setLifestyle(getRandomItem(lifestyles));
        
        user.setProfileCompleted(true);
        user.setOnline(random.nextBoolean());
        
        return user;
    }
    
    private String getRandomItem(List<String> items) {
        return items.get(random.nextInt(items.size()));
    }
    
    private String getRandomItems(List<String> items, int count) {
        // Create a copy of the list and shuffle it
        List<String> shuffled = new ArrayList<>(items);
        Collections.shuffle(shuffled, random);
        
        // Take the first 'count' items from the shuffled list
        return shuffled.stream()
                .limit(count)
                .reduce((a, b) -> a + ", " + b)
                .orElse("");
    }
    
    private Gender getRandomGender() {
        Gender[] genders = Gender.values();
        return genders[random.nextInt(genders.length)];
    }
    
    private LookingFor getRandomLookingFor() {
        LookingFor[] lookingFor = LookingFor.values();
        return lookingFor[random.nextInt(lookingFor.length)];
    }
    
    private String generateRandomAbout() {
        String[] templates = {
            "I'm a passionate %s who loves %s. Looking for someone who shares my love for %s.",
            "Adventure seeker and %s enthusiast. I enjoy %s and am always up for trying new things.",
            "Creative soul with a passion for %s. I spend my free time %s and exploring new places.",
            "Down-to-earth person who enjoys %s. I'm looking for genuine connections and meaningful conversations.",
            "Life is an adventure and I'm looking for someone to share it with. I love %s and %s."
        };
        
        String template = templates[random.nextInt(templates.length)];
        String interest1 = getRandomItem(interests);
        String hobby1 = getRandomItem(hobbies);
        String interest2 = getRandomItem(interests);
        
        return String.format(template, interest1, hobby1, interest2);
    }
} 